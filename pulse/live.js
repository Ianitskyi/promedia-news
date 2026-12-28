// Інструменти Claude для текстових трансляцій «Наживо» (рішення Андрія Яніцького, 28.12.2026).
// Поки лише закрита тестова версія: відкрити трансляцію читачам звідси неможливо.
import { startStream, addEntry, updateEntry, updateStream, finishStream, createUpload, listEntries, getStream, ensureLiveSchema, isLive, streamUrl, SITE } from "../src/lib/liveStore.js";

const S = (description) => ({ type: "string", description });
const stream = S("slug трансляції");
const schema = (properties, required) => ({ type: "object", properties, required, additionalProperties: false });
const RULE = " Лише в чаті, де редактор написав «Починаємо трансляцію», і до «Завершуємо трансляцію».";
const write = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

export const LIVE_TOOLS = [
  { name: "live_start", title: "Наживо: почати", description: "Створює закриту тестову трансляцію й повертає секретне посилання." + RULE, annotations: write,
    inputSchema: schema({ slug: S("латиниця, цифри, дефіси"), title: S("Заголовок"), lead: S("Одне-два речення: що відбувається"), summary: { type: "array", items: { type: "string" }, description: "«Головне», до 7 пунктів" } }, ["slug", "title"]) },
  { name: "live_post", title: "Наживо: додати запис", description: "Додає запис угору трансляції. Текст — нотатка редактора після мовної правки, без нових фактів; у лапках лише те, що редактор позначив як дослівне. Серйозні звинувачення проти конкретних людей — лише після окремого «так»." + RULE, annotations: { ...write, idempotentHint: true },
    inputSchema: schema({ stream, request_id: S("Унікальний ідентифікатор запису; при повторі виклику — той самий, щоб не було дубля"), author: S("Хто передає з місця: ім'я та прізвище"), title: S("Короткий заголовок запису"), text: S("Текст (markdown)"), photo_url: S("Адреса з live_photo_upload"), photo_alt: S("Опис фото для незрячих"), photo_caption: S("Підпис: хто на фото, автор фото") }, ["stream", "request_id", "author"]) },
  { name: "live_edit", title: "Наживо: змінити запис", description: "Дописує контекст (лише з відкритого джерела, з посиланням), виправляє або прибирає запис. Суттєва помилка — обов'язково з correction («Виправлено о 15:40: …»). Незадані поля не змінюються.", annotations: { ...write, destructiveHint: true },
    inputSchema: schema({ stream, entry_id: { type: "integer" }, title: S("Новий заголовок"), text: S("Новий текст"), context: S("Блок «Контекст» із посиланням на джерело"), correction: S("Видима примітка про виправлення"), photo_alt: S("Опис фото"), photo_caption: S("Підпис фото"), remove: { type: "boolean", description: "true — прибрати запис" } }, ["stream", "entry_id"]) },
  { name: "live_header", title: "Наживо: заголовок і «Головне»", description: "Змінює заголовок, вступ і список «Головне» вгорі сторінки.", annotations: write,
    inputSchema: schema({ stream, title: S("Заголовок"), lead: S("Вступ"), summary: { type: "array", items: { type: "string" }, description: "Увесь список наново, до 7 пунктів" } }, ["stream"]) },
  { name: "live_photo_upload", title: "Наживо: завантажити фото", description: "Дає одноразовий дозвіл на одне фото (15 хв). Спершу зменшити фото до 1600 px, застосувати EXIF-поворот і прибрати метадані (там бувають координати), тоді надіслати файл: POST на upload_url із заголовками Authorization і Content-Type. Далі photo_url — у live_post.", annotations: write,
    inputSchema: schema({ stream, content_type: { type: "string", enum: ["image/jpeg", "image/png", "image/webp"] } }, ["stream", "content_type"]) },
  { name: "live_finish", title: "Наживо: завершити", description: "Завершує трансляцію: позначка «Наживо» зникає, нові записи не приймаються. Після «Завершуємо трансляцію».", annotations: write, inputSchema: schema({ stream }, ["stream"]) },
  { name: "live_status", title: "Наживо: стан", description: "Без stream — перелік трансляцій; зі stream — усі записи з номерами.", annotations: { readOnlyHint: true }, inputSchema: schema({ stream }, []) }
];

const brief = (s) => ({ stream: s.slug, title: s.title, live: isLive(s), status: s.status, mode: "закритий тест", url: streamUrl(s), cover_preview: `${streamUrl(s)}&view=cover` });

export async function callLiveTool(db, name, args) {
  switch (name) {
    case "live_start": return brief(await startStream(db, args));
    case "live_post": {
      const r = await addEntry(db, args);
      return { entry_id: r.entry.id, posted_at: r.entry.created_at, duplicate: r.duplicate, url: `${streamUrl(r.stream)}#e${r.entry.id}` };
    }
    case "live_edit": { const r = await updateEntry(db, args); return { entry_id: r.entry_id, removed: r.removed, url: streamUrl(r.stream) }; }
    case "live_header": return brief(await updateStream(db, args));
    case "live_photo_upload": {
      const u = await createUpload(db, args);
      return { upload_url: `${SITE}/api/live/photo`, headers: { Authorization: `Bearer ${u.token}`, "Content-Type": args.content_type }, photo_url: u.photo_url, expires_in_minutes: 15 };
    }
    case "live_finish": return brief(await finishStream(db, args));
    case "live_status": {
      await ensureLiveSchema(db);
      if (!args.stream) {
        const { results } = await db.prepare("SELECT * FROM live_streams ORDER BY started_at DESC LIMIT 20").all();
        return { streams: (results || []).map(brief) };
      }
      const s = await getStream(db, args.stream);
      if (!s) throw new Error(`Трансляції «${args.stream}» немає`);
      return { ...brief(s), lead: s.lead, summary: JSON.parse(s.summary), entries: await listEntries(db, s.slug) };
    }
  }
}
