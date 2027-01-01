import { getCurrentUser, hashPassword, createUserSession, sessionCookieHeader } from "../lib/auth.js";
import { uniqueSlug } from "../lib/slug.js";
import { markdownToPlainText } from "../lib/markdown.js";
import { handleAdminPushRoute } from "../lib/push.js";
import { handleAdminSubdomainsRoute } from "../lib/subdomains.js";
import { completeArticleDraft, generateArticleAssist } from "../lib/articleAssist.js";
import { normalizeUkrainianFields } from "../lib/typography.js";
import { isPinActive, pinUntilDate, resolvePinUntil } from "../lib/pinning.js";
import { keepSingleLead } from "../lib/leadStory.js";

function json(data, status, extraHeaders) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", ...(extraHeaders || {}) }
  });
}

function serializeArticle(a) {
  a = normalizeUkrainianFields(a);
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    titleEn: a.title_en,
    titleCrh: a.title_crh,
    excerpt: a.excerpt,
    excerptEn: a.excerpt_en,
    excerptCrh: a.excerpt_crh,
    bodyMd: a.body_md,
    bodyMdEn: a.body_md_en,
    bodyMdCrh: a.body_md_crh,
    coverImageUrl: a.cover_image_url,
    coverImageUrlEn: a.cover_image_url_en,
    coverImageUrlCrh: a.cover_image_url_crh,
    coverCropData: JSON.parse(a.cover_crop_data || "{}"), coverCropDataEn: JSON.parse(a.cover_crop_data_en || "{}"),
    coverCropDataCrh: JSON.parse(a.cover_crop_data_crh || "{}"),
    tags: JSON.parse(a.tags || "[]"),
    relatedMediaIds: JSON.parse(a.related_media_ids || "[]"),
    isImportant: Boolean(a.is_important),
    // Прострочене закріплення вважається знятим (термін — до кінця дня pinnedUntil за Києвом).
    isPinned: isPinActive(a),
    pinnedAt: isPinActive(a) ? a.pinned_at : null,
    pinnedUntil: isPinActive(a) ? pinUntilDate(a) : null,
    cardStyle: a.card_style || "auto",
    status: a.status,
    authorId: a.author_id,
    publishedAt: a.published_at,
    createdAt: a.created_at,
    updatedAt: a.updated_at,
    deletedAt: a.deleted_at
  };
}

const VIDEO_TYPES = { "video/mp4": "mp4", "video/webm": "webm" };
const AUDIO_TYPES = { "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/wave": "wav" };

function extFromContentType(ct) {
  if (AUDIO_TYPES[ct]) return AUDIO_TYPES[ct];
  if (VIDEO_TYPES[ct]) return VIDEO_TYPES[ct];
  if (ct === "image/png") return "png";
  if (ct === "image/webp") return "webp";
  if (ct === "image/gif") return "gif";
  return "jpg";
}

function normalizeCardStyle(value) {
  return value === "hero" ? "hero" : "auto";
}

function articleAssistErrorMessage(err) {
  const message = String(err && err.message ? err.message : err || "");
  if (/no credits|billing|insufficient_quota|quota/i.test(message)) {
    return "В OpenAI API закінчилися кредити. Поповніть баланс або підключіть оплату в OpenAI Platform Billing, після цього автопереклад запрацює.";
  }
  if (/api key|authentication|unauthorized|invalid.*key/i.test(message)) {
    return "OpenAI API key не приймається. Перевірте, чи правильний ключ додано в секрет OPENAI_API_KEY.";
  }
  if (/model|does not exist|access/i.test(message)) {
    return "OpenAI зараз не приймає вибрану модель для цього ключа. Можна задати іншу модель через OPENAI_MODEL.";
  }
  return "Автопереклад зараз недоступний. Спробуйте пізніше або продовжуйте вручну.";
}

export async function handleAdminRoute(request, env, url) {
  const db = env.DB;
  const user = await getCurrentUser(request, env);
  if (!user) return json({ error: "unauthenticated" }, 401);

  if (url.pathname.startsWith("/api/admin/push/")) {
    const res = await handleAdminPushRoute(request, env, url, user);
    if (res) return res;
  }

  if (url.pathname.startsWith("/api/admin/subdomains")) {
    const res = await handleAdminSubdomainsRoute(request, env, url, user);
    if (res) return res;
  }

  // ---- Статті ----

  if (url.pathname === "/api/admin/articles/assist" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    if (!body || !body.title) return json({ error: "title обов'язковий" }, 400);
    try {
      const suggestions = await generateArticleAssist(env, {
        title: body.title,
        excerpt: body.excerpt || markdownToPlainText(body.bodyMd || "", 200),
        bodyMd: body.bodyMd
      });
      if (!suggestions) return json({ error: "Автопереклад ще не підключений: бракує OPENAI_API_KEY." }, 503);
      return json({ suggestions });
    } catch (err) {
      console.warn("Live article assist failed", err && err.message ? err.message : err);
      return json({ error: articleAssistErrorMessage(err) }, 502);
    }
  }

  if (url.pathname === "/api/admin/articles/translate-missing" && request.method === "POST") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);

    const article = await db.prepare(`
      SELECT * FROM articles
      WHERE deleted_at IS NULL
        AND status = 'published'
        AND (TRIM(COALESCE(title_en, '')) = '' OR TRIM(COALESCE(excerpt_en, '')) = '' OR TRIM(COALESCE(body_md_en, '')) = ''
          OR TRIM(COALESCE(title_crh, '')) = '' OR TRIM(COALESCE(excerpt_crh, '')) = '' OR TRIM(COALESCE(body_md_crh, '')) = '')
      ORDER BY published_at DESC
      LIMIT 1
    `).first();

    if (!article) return json({ done: true, remaining: 0 });

    let translated;
    try {
      translated = await completeArticleDraft({
        title: article.title,
        titleEn: article.title_en,
        titleCrh: article.title_crh,
        excerpt: article.excerpt,
        excerptEn: article.excerpt_en,
        excerptCrh: article.excerpt_crh,
        bodyMd: article.body_md,
        bodyMdEn: article.body_md_en,
        bodyMdCrh: article.body_md_crh,
        tags: JSON.parse(article.tags || "[]")
      }, env);
    } catch (err) {
      return json({ error: articleAssistErrorMessage(err) }, 502);
    }

    if (!translated.titleCrh || !translated.bodyMdCrh) {
      return json({ error: "Автопереклад не повернув кримськотатарський текст. Спробуйте пізніше." }, 502);
    }

    const now = new Date().toISOString();
    await db.prepare(`
      UPDATE articles SET title_en = ?, title_crh = ?, excerpt_en = ?, excerpt_crh = ?,
        body_md_en = ?, body_md_crh = ?, tags = ?, updated_at = ?
      WHERE id = ?
    `).bind(
      translated.titleEn || article.title_en,
      translated.titleCrh || article.title_crh,
      translated.excerptEn || article.excerpt_en,
      translated.excerptCrh || article.excerpt_crh,
      translated.bodyMdEn || article.body_md_en,
      translated.bodyMdCrh || article.body_md_crh,
      JSON.stringify(translated.tags || JSON.parse(article.tags || "[]")),
      now,
      article.id
    ).run();

    const remainingRow = await db.prepare(`
      SELECT COUNT(*) AS count FROM articles
      WHERE deleted_at IS NULL
        AND status = 'published'
        AND (TRIM(COALESCE(title_en, '')) = '' OR TRIM(COALESCE(excerpt_en, '')) = '' OR TRIM(COALESCE(body_md_en, '')) = ''
          OR TRIM(COALESCE(title_crh, '')) = '' OR TRIM(COALESCE(excerpt_crh, '')) = '' OR TRIM(COALESCE(body_md_crh, '')) = '')
    `).first();
    return json({
      done: Number(remainingRow.count || 0) === 0,
      translated: article.title,
      remaining: Number(remainingRow.count || 0)
    });
  }

  // Rebuild just the Crimean Tatar fields from the Ukrainian source. This is
  // intentionally admin-only: it overwrites a live translation, while leaving
  // the Ukrainian original, English version, tags, and publication settings intact.
  const retranslateCrhMatch = url.pathname.match(/^\/api\/admin\/articles\/(\d+)\/retranslate-crh$/);
  if (retranslateCrhMatch && request.method === "POST") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);
    const id = parseInt(retranslateCrhMatch[1], 10);
    const article = await db.prepare("SELECT * FROM articles WHERE id = ? AND deleted_at IS NULL").bind(id).first();
    if (!article) return json({ error: "not_found" }, 404);
    if (!article.title || !article.body_md) return json({ error: "Заголовок і текст обов'язкові" }, 400);

    let translated;
    try {
      translated = await generateArticleAssist(env, {
        title: article.title,
        excerpt: article.excerpt || markdownToPlainText(article.body_md || "", 200),
        bodyMd: article.body_md
      });
    } catch (err) {
      return json({ error: articleAssistErrorMessage(err) }, 502);
    }

    if (!translated || !translated.titleCrh || !translated.excerptCrh || !translated.bodyMdCrh) {
      return json({ error: "Автопереклад не повернув повний кримськотатарський текст. Спробуйте пізніше." }, 502);
    }

    const now = new Date().toISOString();
    await db.prepare(`
      UPDATE articles SET title_crh = ?, excerpt_crh = ?, body_md_crh = ?, updated_at = ?
      WHERE id = ?
    `).bind(
      translated.titleCrh,
      translated.excerptCrh,
      translated.bodyMdCrh,
      now,
      id
    ).run();
    const updated = await db.prepare("SELECT * FROM articles WHERE id = ?").bind(id).first();
    return json({ item: serializeArticle(updated) });
  }

  if (url.pathname === "/api/admin/articles" && request.method === "GET") {
    const isAdmin = user.role === "admin";
    const { results } = isAdmin
      ? await db.prepare("SELECT * FROM articles WHERE deleted_at IS NULL ORDER BY updated_at DESC").all()
      : await db.prepare("SELECT * FROM articles WHERE author_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC").bind(user.id).all();
    return json({ items: results.map(serializeArticle) });
  }

  if (url.pathname === "/api/admin/articles/trash" && request.method === "GET") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);
    const { results } = await db.prepare(
      "SELECT * FROM articles WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC"
    ).all();
    return json({ items: results.map(serializeArticle) });
  }

  const restoreMatch = url.pathname.match(/^\/api\/admin\/articles\/(\d+)\/restore$/);
  if (restoreMatch && request.method === "POST") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);
    const id = parseInt(restoreMatch[1], 10);
    const article = await db.prepare("SELECT * FROM articles WHERE id = ? AND deleted_at IS NOT NULL").bind(id).first();
    if (!article) return json({ error: "not_found" }, 404);
    const now = new Date().toISOString();
    // Кілька новин можуть мати «З фото на першій»: на комп'ютері головна — найсвіжіша з них.
    await db.prepare("UPDATE articles SET deleted_at = NULL, updated_at = ? WHERE id = ?").bind(now, id).run();
    return json({ ok: true });
  }

  const permanentDeleteMatch = url.pathname.match(/^\/api\/admin\/articles\/(\d+)\/permanent$/);
  if (permanentDeleteMatch && request.method === "DELETE") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);
    const id = parseInt(permanentDeleteMatch[1], 10);
    const article = await db.prepare("SELECT id FROM articles WHERE id = ? AND deleted_at IS NOT NULL").bind(id).first();
    if (!article) return json({ error: "not_found" }, 404);
    await db.prepare("DELETE FROM articles WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  // Закріплення новини вгорі стрічки (як «закріплене повідомлення» в Telegram/WhatsApp).
  // Закріплена може бути лише одна: нове закріплення знімає попереднє. Лише для адміністраторів.
  const pinMatch = url.pathname.match(/^\/api\/admin\/articles\/(\d+)\/pin$/);
  if (pinMatch && request.method === "POST") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);
    const id = parseInt(pinMatch[1], 10);
    const body = await request.json().catch(() => ({}));
    const article = await db.prepare("SELECT id FROM articles WHERE id = ? AND deleted_at IS NULL").bind(id).first();
    if (!article) return json({ error: "not_found" }, 404);
    let until = null;
    if (body.pinned !== false) {
      const resolved = resolvePinUntil(body.pinnedUntil);
      if (resolved.error) return json({ error: resolved.error }, 400);
      until = resolved.until;
    }
    await setArticlePinned(db, id, body.pinned !== false, until);
    const updated = await db.prepare("SELECT * FROM articles WHERE id = ?").bind(id).first();
    return json({ item: serializeArticle(updated) });
  }

  if (url.pathname === "/api/admin/articles" && request.method === "POST") {
    let body = await request.json().catch(() => null);
    if (!body || !body.title) return json({ error: "title обов'язковий" }, 400);
    body = await completeArticleDraft(body, env);
    const slug = await uniqueSlug(db, body.title);
    const excerpt = body.excerpt || markdownToPlainText(body.bodyMd || "", 200);
    const now = new Date().toISOString();
    const result = await db.prepare(`
      INSERT INTO articles (slug, title, title_en, title_crh, excerpt, excerpt_en, excerpt_crh, body_md, body_md_en, body_md_crh,
        cover_image_url, cover_image_url_en, cover_image_url_crh, cover_crop_data, cover_crop_data_en, cover_crop_data_crh, tags, related_media_ids, is_important, card_style, status, author_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)
    `).bind(
      slug, body.title, body.titleEn || null, body.titleCrh || null, excerpt, body.excerptEn || null, body.excerptCrh || null,
      body.bodyMd || "", body.bodyMdEn || null, body.bodyMdCrh || null, body.coverImageUrl || null, body.coverImageUrlEn || null, body.coverImageUrlCrh || null, JSON.stringify(body.coverCropData || {}), JSON.stringify(body.coverCropDataEn || {}), JSON.stringify(body.coverCropDataCrh || {}),
      JSON.stringify(body.tags || []), JSON.stringify(body.relatedMediaIds || []),
      body.isImportant ? 1 : 0,
      normalizeCardStyle(body.cardStyle),
      user.id, now, now
    ).run();
    const article = await db.prepare("SELECT * FROM articles WHERE id = ?").bind(result.meta.last_row_id).first();
    return json({ item: serializeArticle(article) }, 201);
  }

  const articleIdMatch = url.pathname.match(/^\/api\/admin\/articles\/(\d+)$/);
  if (articleIdMatch) {
    const id = parseInt(articleIdMatch[1], 10);
    const article = await db.prepare("SELECT * FROM articles WHERE id = ? AND deleted_at IS NULL").bind(id).first();
    if (!article) return json({ error: "not_found" }, 404);
    const canEdit = user.role === "admin" || article.author_id === user.id;
    if (!canEdit) return json({ error: "forbidden" }, 403);

    if (request.method === "PUT") {
      let body = await request.json().catch(() => null);
      if (!body) return json({ error: "invalid_body" }, 400);
      // Закріплення перевіряємо до збереження, щоб неправильна дата не лишила новину напівзбереженою.
      let pinChange = null;
      if (body.isPinned !== undefined && user.role === "admin") {
        const wasPinned = isPinActive(article);
        if (body.isPinned) {
          const resolved = resolvePinUntil(body.pinnedUntil);
          if (resolved.error) return json({ error: resolved.error }, 400);
          if (!wasPinned || resolved.date !== pinUntilDate(article)) pinChange = { pinned: true, until: resolved.until };
        } else if (article.pinned_at) {
          pinChange = { pinned: false };
        }
      }
      body = await completeArticleDraft({
        ...body,
        title: body.title ?? article.title,
        titleEn: body.titleEn ?? article.title_en,
        titleCrh: body.titleCrh ?? article.title_crh,
        excerpt: body.excerpt !== undefined ? body.excerpt : article.excerpt,
        excerptEn: body.excerptEn ?? article.excerpt_en,
        excerptCrh: body.excerptCrh ?? article.excerpt_crh,
        bodyMd: body.bodyMd ?? article.body_md,
        bodyMdEn: body.bodyMdEn ?? article.body_md_en,
        bodyMdCrh: body.bodyMdCrh ?? article.body_md_crh,
        coverImageUrlEn: body.coverImageUrlEn ?? article.cover_image_url_en,
        tags: body.tags ?? JSON.parse(article.tags || "[]")
      }, env);
      const excerpt = body.excerpt !== undefined ? body.excerpt : article.excerpt;
      await db.prepare(`
        UPDATE articles SET title = ?, title_en = ?, title_crh = ?, excerpt = ?, excerpt_en = ?, excerpt_crh = ?,
          body_md = ?, body_md_en = ?, body_md_crh = ?, cover_image_url = ?, cover_image_url_en = ?, cover_image_url_crh = ?, cover_crop_data = ?, cover_crop_data_en = ?, cover_crop_data_crh = ?, tags = ?, related_media_ids = ?,
          is_important = ?, card_style = ?,
          updated_at = ?
        WHERE id = ?
      `).bind(
        body.title ?? article.title,
        body.titleEn ?? article.title_en,
        body.titleCrh ?? article.title_crh,
        excerpt,
        body.excerptEn ?? article.excerpt_en,
        body.excerptCrh ?? article.excerpt_crh,
        body.bodyMd ?? article.body_md,
        body.bodyMdEn ?? article.body_md_en,
        body.bodyMdCrh ?? article.body_md_crh,
        body.coverImageUrl ?? article.cover_image_url,
        body.coverImageUrlEn ?? article.cover_image_url_en,
        body.coverImageUrlCrh === undefined ? article.cover_image_url_crh : body.coverImageUrlCrh,
        JSON.stringify(body.coverCropData ?? JSON.parse(article.cover_crop_data || "{}")),
        JSON.stringify(body.coverCropDataEn ?? JSON.parse(article.cover_crop_data_en || "{}")),
        JSON.stringify(body.coverCropDataCrh ?? JSON.parse(article.cover_crop_data_crh || "{}")),
        JSON.stringify(body.tags ?? JSON.parse(article.tags || "[]")),
        JSON.stringify(body.relatedMediaIds ?? JSON.parse(article.related_media_ids || "[]")),
        body.isImportant === undefined ? article.is_important : (body.isImportant ? 1 : 0),
        body.cardStyle === undefined ? (article.card_style || "auto") : normalizeCardStyle(body.cardStyle),
        new Date().toISOString(),
        id
      ).run();
      if (pinChange) await setArticlePinned(db, id, pinChange.pinned, pinChange.until);
      if (body.cardStyle !== undefined) await keepSingleLead(db, { id });
      const updated = await db.prepare("SELECT * FROM articles WHERE id = ?").bind(id).first();
      return json({ item: serializeArticle(updated) });
    }

    if (request.method === "DELETE") {
      const now = new Date().toISOString();
      await db.prepare("UPDATE articles SET deleted_at = ?, updated_at = ?, pinned_at = NULL, pinned_until = NULL WHERE id = ?")
        .bind(now, now, id).run();
      return json({ ok: true, deletedAt: now });
    }
  }

  const publishMatch = url.pathname.match(/^\/api\/admin\/articles\/(\d+)\/publish$/);
  if (publishMatch && request.method === "POST") {
    const id = parseInt(publishMatch[1], 10);
    const article = await db.prepare("SELECT * FROM articles WHERE id = ? AND deleted_at IS NULL").bind(id).first();
    if (!article) return json({ error: "not_found" }, 404);
    if (user.role !== "admin" && article.author_id !== user.id) return json({ error: "forbidden" }, 403);
    if (!article.title || !article.body_md) return json({ error: "Заголовок і текст обов'язкові перед публікацією" }, 400);
    const now = new Date().toISOString();
    await db.prepare(
      "UPDATE articles SET status = 'published', published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?"
    ).bind(now, now, id).run();
    await keepSingleLead(db, { id });
    return json({ ok: true });
  }

  const unpublishMatch = url.pathname.match(/^\/api\/admin\/articles\/(\d+)\/unpublish$/);
  if (unpublishMatch && request.method === "POST") {
    const id = parseInt(unpublishMatch[1], 10);
    const article = await db.prepare("SELECT * FROM articles WHERE id = ? AND deleted_at IS NULL").bind(id).first();
    if (!article) return json({ error: "not_found" }, 404);
    if (user.role !== "admin" && article.author_id !== user.id) return json({ error: "forbidden" }, 403);
    await db.prepare("UPDATE articles SET status = 'draft', pinned_at = NULL, pinned_until = NULL, updated_at = ? WHERE id = ?")
      .bind(new Date().toISOString(), id).run();
    return json({ ok: true });
  }

  // ---- Завантаження зображень ----

  if (url.pathname === "/api/admin/upload" && request.method === "POST") {
    const contentType = request.headers.get("Content-Type") || "";
    const isAudio = Boolean(AUDIO_TYPES[contentType]);
    const isVideo = Boolean(VIDEO_TYPES[contentType]);
    if (!contentType.startsWith("image/") && !isAudio && !isVideo) {
      return json({ error: "Дозволені лише зображення, аудіо (MP3, M4A, OGG, WAV, AAC) та відео (MP4, WebM)" }, 400);
    }
    const bodyBuffer = await request.arrayBuffer();
    // Відео: обкладинка-петля має бути до 4 МБ (вимоги — CLAUDE_CODE_NEWS_EDITING.md), відео в тексті — до 30 МБ.
    const maxMb = isAudio ? 40 : isVideo ? 30 : 8;
    if (bodyBuffer.byteLength > maxMb * 1024 * 1024) {
      return json({ error: `Файл завеликий (максимум ${maxMb} МБ)` }, 400);
    }
    const ext = extFromContentType(contentType);
    const key = `articles/${crypto.randomUUID()}.${ext}`;
    await env.IMAGES.put(key, bodyBuffer, { httpMetadata: { contentType } });
    const publicUrl = env.IMAGES_PUBLIC_BASE_URL
      ? `${env.IMAGES_PUBLIC_BASE_URL.replace(/\/$/, "")}/${key}`
      : `/img-storage/${key}`;
    return json({ url: publicUrl });
  }

  // ---- Користувачі (лише admin) ----

  if (url.pathname === "/api/admin/users" && request.method === "GET") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);
    const { results } = await db.prepare("SELECT id, email, name, role, created_at FROM users ORDER BY created_at").all();
    return json({ items: results });
  }

  if (url.pathname === "/api/admin/users" && request.method === "POST") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);
    const body = await request.json().catch(() => null);
    if (!body || !body.email || !body.password || !body.name) {
      return json({ error: "email, password, name обов'язкові" }, 400);
    }
    if (body.password.length < 10) return json({ error: "Пароль має бути не менше 10 символів" }, 400);
    const existing = await db.prepare("SELECT id FROM users WHERE email = ?").bind(body.email.toLowerCase().trim()).first();
    if (existing) return json({ error: "Користувач із таким email вже існує" }, 409);
    const passwordHash = await hashPassword(body.password);
    const role = body.role === "admin" ? "admin" : "author";
    const result = await db.prepare(
      "INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)"
    ).bind(body.email.toLowerCase().trim(), passwordHash, body.name, role).run();
    return json({ id: result.meta.last_row_id, email: body.email, name: body.name, role }, 201);
  }

  const userIdMatch = url.pathname.match(/^\/api\/admin\/users\/(\d+)$/);
  if (userIdMatch && request.method === "PUT") {
    const id = parseInt(userIdMatch[1], 10);
    const isSelf = id === user.id;
    if (user.role !== "admin" && !isSelf) return json({ error: "forbidden" }, 403);
    const body = await request.json().catch(() => null);
    if (!body) return json({ error: "invalid_body" }, 400);

    let headers;
    if (body.password) {
      if (body.password.length < 10) return json({ error: "Пароль має бути не менше 10 символів" }, 400);
      const passwordHash = await hashPassword(body.password);
      await db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(passwordHash, id).run();
      // Зміна пароля скасовує старі сесії; собі одразу видаємо нову.
      if (isSelf) headers = { "Set-Cookie": sessionCookieHeader(await createUserSession({ ...user, password_hash: passwordHash }, env.AUTH_SECRET)) };
    }
    if (user.role === "admin" && body.role) {
      await db.prepare("UPDATE users SET role = ? WHERE id = ?").bind(body.role === "admin" ? "admin" : "author", id).run();
    }
    if (user.role === "admin" && body.name) {
      await db.prepare("UPDATE users SET name = ? WHERE id = ?").bind(body.name, id).run();
    }
    return json({ ok: true }, 200, headers);
  }

  if (userIdMatch && request.method === "DELETE") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);
    const id = parseInt(userIdMatch[1], 10);
    if (id === user.id) return json({ error: "Не можна видалити власний акаунт" }, 400);
    await db.prepare("DELETE FROM users WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  return null;
}


// until — UTC-момент кінця закріплення (resolvePinUntil): закріплення завжди з терміном.
async function setArticlePinned(db, id, pinned, until) {
  if (pinned) {
    await db.batch([
      db.prepare("UPDATE articles SET pinned_at = NULL, pinned_until = NULL WHERE pinned_at IS NOT NULL AND id != ?").bind(id),
      db.prepare("UPDATE articles SET pinned_at = ?, pinned_until = ? WHERE id = ?").bind(new Date().toISOString(), until, id)
    ]);
  } else {
    await db.prepare("UPDATE articles SET pinned_at = NULL, pinned_until = NULL WHERE id = ?").bind(id).run();
  }
}
