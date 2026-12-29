// Коментарі читачів ПроМедіа (П3). Без залежностей; текст вставляється лише як textContent.
(function () {
  const root = document.querySelector(".article-comments");
  if (!root) return;
  const app = root.querySelector(".article-comments-app");
  const slug = root.dataset.article;
  const lang = root.dataset.lang || "uk";
  const LOCALES = { uk: "uk-UA", en: "en-GB", crh: "uk-UA", de: "de-DE", pl: "pl-PL", fr: "fr-FR", ja: "ja-JP" };
  const TEXTS = { uk: {
    ranks: { reader: "Читач", intern: "Стажер", reporter: "Репортер" },
    login: "Увійти, щоб коментувати", logout: "Вийти", placeholder: "Ваш коментар", send: "Надіслати",
    pending: "Чекає на модерацію", helpful: "Корисний", report: "Поскаржитися", pick: "Вибір редакції",
    sent: "Дякуємо! Коментар з’явиться після модерації.", published: "Коментар опубліковано.",
    empty: "Коментарів ще немає. Будьте першими.", you: "Ви", coins: "монет", blocked: "Коментування для вашого акаунта вимкнено.",
    rules: "Правила спільноти", reasons: { spam: "Спам", abuse: "Образи", misinformation: "Неправда", privacy: "Особисті дані", other: "Інше" },
    nameAsk: "Як вас підписати?", nameHint: "Це ім’я побачать інші читачі. Його можна змінити будь-коли.", nameSave: "Зберегти ім’я", nameEdit: "Змінити ім’я",
    nameErr: "Це ім’я не підходить: потрібно від 2 до 40 символів, без посилань і слів «ПроМедіа», «редакція», «модератор».",
    err: "Не вдалося. Спробуйте ще раз.", rate: "Забагато коментарів поспіль. Спробуйте за кілька хвилин.",
  }, en: {
    ranks: { reader: "Reader", intern: "Intern", reporter: "Reporter" },
    login: "Sign in to comment", logout: "Sign out", placeholder: "Your comment", send: "Post",
    pending: "Awaiting moderation", helpful: "Helpful", report: "Report", pick: "Editors’ pick",
    sent: "Thank you! Your comment will appear after moderation.", published: "Comment published.",
    empty: "No comments yet.", you: "You", coins: "coins", blocked: "Commenting is disabled for your account.",
    rules: "Community rules", reasons: { spam: "Spam", abuse: "Abuse", misinformation: "False information", privacy: "Personal data", other: "Other" },
    nameAsk: "What name should we show?", nameHint: "Other readers will see this name. You can change it at any time.", nameSave: "Save name", nameEdit: "Change name",
    nameErr: "This name can’t be used: it needs 2 to 40 characters, with no links or words such as “ProMedia” or “admin”.",
    err: "Something went wrong. Please try again.", rate: "Too many comments. Try again in a few minutes.",
  }, crh: {
    ranks: { reader: "Oquyıcı", intern: "Stajyer", reporter: "Muhbir" },
    login: "Yorum yazmaq içün kiriñiz", logout: "Çıqmaq", placeholder: "Yorumıñız", send: "Yibermek",
    pending: "Moderatsiyanı bekley", helpful: "Faydalı", report: "Şikâyet etmek", pick: "Redaktsiyanıñ saylavı",
    sent: "Sağ oluñız! Yorum moderatsiyadan soñ peyda olacaq.", published: "Yorum neşir etildi.",
    empty: "Yorumlar daa yoq.", you: "Siz", coins: "moneta", blocked: "Akkauntıñız içün yorum yazuv qapatıldı.",
    rules: "Muzakere qaideleri", reasons: { spam: "Spam", abuse: "Aqaret", misinformation: "Yalan malümat", privacy: "Şahsiy malümat", other: "Başqa" },
    nameAsk: "Yorumnı angi adnen imzalaycaqsıñız?", nameHint: "Bu adnı başqa oquyıcılar körecek. Onı istegen vaqıt deñiştirmek mümkün.", nameSave: "Adnı saqlamaq", nameEdit: "Adnı deñiştirmek",
    nameErr: "Bu ad kelişmey: 2–40 işaret, bağlantısız ve «ProMedia» ya da «admin» kibi sözlersiz olmalı.",
    err: "Olmadı. Bir daa deñep baqıñız.", rate: "Pek çoq yorum. Bir qaç daqqadan soñ deñep baqıñız.",
  }, de: {
    ranks: { reader: "Leser", intern: "Praktikant", reporter: "Reporter" },
    login: "Anmelden und kommentieren", logout: "Abmelden", placeholder: "Ihr Kommentar", send: "Senden",
    pending: "Wartet auf Freigabe", helpful: "Hilfreich", report: "Melden", pick: "Auswahl der Redaktion",
    sent: "Danke! Ihr Kommentar erscheint nach der Prüfung.", published: "Kommentar veröffentlicht.",
    empty: "Noch keine Kommentare.", you: "Sie", coins: "Münzen", blocked: "Für Ihr Konto ist das Kommentieren deaktiviert.",
    rules: "Diskussionsregeln", reasons: { spam: "Spam", abuse: "Beleidigung", misinformation: "Falschinformation", privacy: "Persönliche Daten", other: "Sonstiges" },
    nameAsk: "Welchen Namen sollen wir anzeigen?", nameHint: "Andere Leser sehen diesen Namen. Sie können ihn jederzeit ändern.", nameSave: "Namen speichern", nameEdit: "Namen ändern",
    nameErr: "Dieser Name ist nicht möglich: 2 bis 40 Zeichen, keine Links und keine Wörter wie „ProMedia“ oder „Admin“.",
    err: "Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.", rate: "Zu viele Kommentare. Bitte versuchen Sie es in ein paar Minuten.",
  }, pl: {
    ranks: { reader: "Czytelnik", intern: "Stażysta", reporter: "Reporter" },
    login: "Zaloguj się, aby komentować", logout: "Wyloguj się", placeholder: "Twój komentarz", send: "Wyślij",
    pending: "Czeka na moderację", helpful: "Pomocny", report: "Zgłoś", pick: "Wybór redakcji",
    sent: "Dziękujemy! Komentarz pojawi się po moderacji.", published: "Komentarz opublikowany.",
    empty: "Nie ma jeszcze komentarzy.", you: "Ty", coins: "monet", blocked: "Komentowanie na tym koncie jest wyłączone.",
    rules: "Zasady dyskusji", reasons: { spam: "Spam", abuse: "Obraza", misinformation: "Nieprawda", privacy: "Dane osobowe", other: "Inne" },
    nameAsk: "Jak podpisać komentarz?", nameHint: "Tę nazwę zobaczą inni czytelnicy. Można ją zmienić w każdej chwili.", nameSave: "Zapisz nazwę", nameEdit: "Zmień nazwę",
    nameErr: "Ta nazwa nie pasuje: od 2 do 40 znaków, bez linków i słów takich jak „ProMedia” czy „admin”.",
    err: "Nie udało się. Spróbuj jeszcze raz.", rate: "Za dużo komentarzy. Spróbuj za kilka minut.",
  }, fr: {
    ranks: { reader: "Lecteur", intern: "Stagiaire", reporter: "Reporter" },
    login: "Se connecter pour commenter", logout: "Se déconnecter", placeholder: "Votre commentaire", send: "Envoyer",
    pending: "En attente de modération", helpful: "Utile", report: "Signaler", pick: "Choix de la rédaction",
    sent: "Merci ! Votre commentaire paraîtra après modération.", published: "Commentaire publié.",
    empty: "Aucun commentaire pour l’instant.", you: "Vous", coins: "pièces", blocked: "Les commentaires sont désactivés pour votre compte.",
    rules: "Règles de discussion", reasons: { spam: "Spam", abuse: "Insultes", misinformation: "Fausse information", privacy: "Données personnelles", other: "Autre" },
    nameAsk: "Quel nom afficher ?", nameHint: "Les autres lecteurs verront ce nom. Vous pouvez le modifier à tout moment.", nameSave: "Enregistrer le nom", nameEdit: "Modifier le nom",
    nameErr: "Ce nom ne convient pas : 2 à 40 caractères, sans lien ni mot comme « ProMedia » ou « admin ».",
    err: "Une erreur s’est produite. Réessayez.", rate: "Trop de commentaires. Réessayez dans quelques minutes.",
  }, ja: {
    ranks: { reader: "読者", intern: "インターン", reporter: "レポーター" },
    login: "ログインしてコメントする", logout: "ログアウト", placeholder: "コメント", send: "送信",
    pending: "承認待ち", helpful: "役に立った", report: "報告する", pick: "編集部のおすすめ",
    sent: "ありがとうございます。コメントは確認後に表示されます。", published: "コメントを公開しました。",
    empty: "コメントはまだありません。", you: "あなた", coins: "コイン", blocked: "このアカウントではコメントできません。",
    rules: "コメントのルール", reasons: { spam: "スパム", abuse: "中傷", misinformation: "誤情報", privacy: "個人情報", other: "その他" },
    nameAsk: "表示する名前", nameHint: "この名前は他の読者に表示されます。いつでも変更できます。", nameSave: "名前を保存", nameEdit: "名前を変更",
    nameErr: "この名前は使えません。2〜40文字で、リンクや「ProMedia」「admin」などの語は使えません。",
    err: "エラーが発生しました。もう一度お試しください。", rate: "コメントが多すぎます。数分後にお試しください。",
  } };
  const T = TEXTS[lang] || TEXTS.en;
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
      bar.append(el("span", { className: "comments-me" }, `${me.needsName ? "" : `${me.displayName} · `}${T.ranks[me.rank] || me.rankLabel} · ${me.coins} ${T.coins}`));
      if (!me.needsName && !editName && !me.blocked) {
        const edit = el("button", { type: "button", className: "comments-link" }, T.nameEdit);
        edit.onclick = () => render(undefined, true);
        bar.append(edit);
      }
      const out = el("button", { type: "button", className: "comments-link" }, T.logout);
      out.onclick = async () => { await api("/auth/reader/logout", { method: "POST" }); render(); };
      bar.append(out);
    } else {
      bar.append(el("a", { className: "comments-login", rel: "nofollow", href: `/auth/reader/login?return=${encodeURIComponent(location.pathname + "#comments")}` }, T.login));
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
      head.append(el("strong", {}, c.mine ? `${c.author} (${T.you})` : c.author), el("time", { dateTime: c.createdAt }, new Date(c.createdAt.replace(" ", "T") + "Z").toLocaleDateString(LOCALES[lang] || "en-GB")));
      if (T.ranks[c.rank]) head.append(el("span", { className: "comment-rank" }, T.ranks[c.rank]));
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
