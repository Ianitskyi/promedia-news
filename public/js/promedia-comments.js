// Коментарі читачів ПроМедіа (П3). Без залежностей; текст вставляється лише як textContent.
(function () {
  const root = document.querySelector(".article-comments");
  if (!root) return;
  const app = root.querySelector(".article-comments-app");
  const slug = root.dataset.article;
  const uk = (root.dataset.lang || "uk") === "uk";
  const T = uk ? {
    login: "Увійти, щоб коментувати", logout: "Вийти", placeholder: "Ваш коментар", send: "Надіслати",
    pending: "Чекає на модерацію", helpful: "Корисний", report: "Поскаржитися", pick: "Вибір редакції",
    sent: "Дякуємо! Коментар з’явиться після модерації.", published: "Коментар опубліковано.",
    empty: "Коментарів ще немає. Будьте першими.", you: "Ви", coins: "монет", blocked: "Коментування для вашого акаунта вимкнено.",
    rules: "Правила спільноти", reasons: { spam: "Спам", abuse: "Образи", misinformation: "Неправда", privacy: "Особисті дані", other: "Інше" },
    nameAsk: "Як вас підписати?", nameHint: "Це ім’я побачать інші читачі. Його можна змінити будь-коли.", nameSave: "Зберегти ім’я", nameEdit: "Змінити ім’я",
    nameErr: "Це ім’я не підходить: потрібно від 2 до 40 символів, без посилань і слів «ПроМедіа», «редакція», «модератор».",
    err: "Не вдалося. Спробуйте ще раз.", rate: "Забагато коментарів поспіль. Спробуйте за кілька хвилин.",
  } : {
    login: "Sign in to comment", logout: "Sign out", placeholder: "Your comment", send: "Post",
    pending: "Awaiting moderation", helpful: "Helpful", report: "Report", pick: "Editors’ pick",
    sent: "Thank you! Your comment will appear after moderation.", published: "Comment published.",
    empty: "No comments yet.", you: "You", coins: "coins", blocked: "Commenting is disabled for your account.",
    rules: "Community rules", reasons: { spam: "Spam", abuse: "Abuse", misinformation: "False information", privacy: "Personal data", other: "Other" },
    nameAsk: "What name should we show?", nameHint: "Other readers will see this name. You can change it at any time.", nameSave: "Save name", nameEdit: "Change name",
    nameErr: "This name can’t be used: it needs 2 to 40 characters, with no links or words such as “ProMedia” or “admin”.",
    err: "Something went wrong. Please try again.", rate: "Too many comments. Try again in a few minutes.",
  };
  const el = (tag, attrs = {}, text) => { const e = document.createElement(tag); Object.assign(e, attrs); if (text != null) e.textContent = text; return e; };
  const api = (path, opts = {}) => fetch(path, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opts });

  async function render(message, editName = false) {
    app.textContent = "";
    let me, list;
    try {
      [me, list] = await Promise.all([api("/api/reader/me").then((r) => r.ok ? r.json() : null), api(`/api/comments?article=${encodeURIComponent(slug)}`).then((r) => r.ok ? r.json() : { comments: [] })]);
    } catch { me = null; list = { comments: [] }; }
    if (!me) { root.hidden = true; return; } // вхід вимкнено
    if (message) app.append(el("p", { className: "comments-note", role: "status" }, message));

    const bar = el("div", { className: "comments-bar" });
    if (me.loggedIn) {
      bar.append(el("span", { className: "comments-me" }, `${me.needsName ? "" : `${me.displayName} · `}${me.rankLabel} · ${me.coins} ${T.coins}`));
      if (!me.needsName && !editName && !me.blocked) {
        const edit = el("button", { type: "button", className: "comments-link" }, T.nameEdit);
        edit.onclick = () => render(undefined, true);
        bar.append(edit);
      }
      const out = el("button", { type: "button", className: "comments-link" }, T.logout);
      out.onclick = async () => { await api("/auth/reader/logout", { method: "POST" }); render(); };
      bar.append(out);
    } else {
      bar.append(el("a", { className: "comments-login", href: `/auth/reader/login?return=${encodeURIComponent(location.pathname + "#comments")}` }, T.login));
    }
    bar.append(el("a", { className: "comments-link", href: "/rules" }, T.rules));
    app.append(bar);

    if (me.loggedIn && me.blocked) app.append(el("p", { className: "comments-note" }, T.blocked));
    else if (me.loggedIn && (me.needsName || editName)) {
      // Спершу ім'я, потім коментар: під «Читач 3717» не підписуємо.
      const form = el("form", { className: "comments-form" });
      const label = el("label", {}, T.nameAsk);
      const input = el("input", { type: "text", name: "displayName", required: true, minLength: 2, maxLength: 40, autocomplete: "name", value: me.needsName ? "" : me.displayName });
      label.append(input);
      const note = el("p", { className: "comments-hint" }, T.nameHint);
      note.setAttribute("aria-live", "polite");
      const btn = el("button", { type: "submit" }, T.nameSave);
      form.append(label, note, btn);
      form.onsubmit = async (e) => {
        e.preventDefault(); btn.disabled = true;
        const r = await api("/api/reader/me", { method: "POST", body: JSON.stringify({ displayName: input.value }) }).catch(() => null);
        if (r && r.ok) { render(); return; }
        note.textContent = r && r.status === 400 ? T.nameErr : T.err;
        btn.disabled = false;
      };
      app.append(form);
    } else if (me.loggedIn) {
      const form = el("form", { className: "comments-form" });
      const ta = el("textarea", { name: "body", required: true, minLength: 2, maxLength: 2000, rows: 4, placeholder: T.placeholder });
      ta.setAttribute("aria-label", T.placeholder);
      const btn = el("button", { type: "submit" }, T.send);
      form.append(ta, btn);
      form.onsubmit = async (e) => {
        e.preventDefault(); btn.disabled = true;
        const r = await api("/api/comments", { method: "POST", body: JSON.stringify({ article: slug, body: ta.value }) });
        const j = await r.json().catch(() => ({}));
        render(r.status === 429 ? T.rate : r.ok ? (j.pending ? T.sent : T.published) : T.err);
      };
      app.append(form);
    }

    const ol = el("ol", { className: "comments-list" });
    if (!list.comments.length) app.append(el("p", { className: "comments-empty" }, T.empty));
    for (const c of list.comments) {
      const li = el("li", { className: "comment" + (c.editorsPick ? " comment--pick" : "") + (c.pending ? " comment--pending" : "") });
      const head = el("div", { className: "comment-head" });
      head.append(el("strong", {}, c.mine ? `${c.author} (${T.you})` : c.author), el("time", { dateTime: c.createdAt }, new Date(c.createdAt.replace(" ", "T") + "Z").toLocaleDateString(uk ? "uk-UA" : "en-GB")));
      if (c.editorsPick) head.append(el("span", { className: "comment-badge" }, T.pick));
      if (c.pending) head.append(el("span", { className: "comment-badge" }, T.pending));
      const body = el("p", { className: "comment-body" }, c.body);
      li.append(head, body);
      if (me.loggedIn && !c.pending) {
        const acts = el("div", { className: "comment-actions" });
        const h = el("button", { type: "button", disabled: c.mine }, `${T.helpful} · ${c.helpful}`);
        h.onclick = async () => { await api(`/api/comments/${c.id}/helpful`, { method: "POST" }); render(); };
        const rep = el("select", {});
        rep.setAttribute("aria-label", T.report);
        rep.append(el("option", { value: "" }, T.report));
        for (const [k, v] of Object.entries(T.reasons)) rep.append(el("option", { value: k }, v));
        rep.onchange = async () => { if (!rep.value) return; await api(`/api/comments/${c.id}/report`, { method: "POST", body: JSON.stringify({ reason: rep.value }) }); rep.disabled = true; };
        if (!c.mine) acts.append(h, rep);
        li.append(acts);
      }
      ol.append(li);
    }
    app.append(ol);
  }
  render();
})();
