/* Вікно пожертви ГО «ПроМедіа» на сайті + віджет WayForPay (власник, 29.12.2026).
   Суми 500 / 1000 / своя (від 500 грн), разово або щомісяця. Підпис робить сервер (/api/donate),
   секретний ключ у браузер не потрапляє. Якщо щось не так — відкриваємо запасну сторінку WayForPay. */
(function () {
  if (window.PMDonate) return;
  var API = "https://news.promedia.report/api/donate";
  var FALLBACK = "https://secure.wayforpay.com/donate/promedia";
  var WIDGET = "https://secure.wayforpay.com/server/pay-widget.js";
  var MIN = 500;
  var T = {
    uk: { email: "Ваша пошта", emailNote: "Надішлемо квитанцію й повідомлятимемо про стан підписки. Без спаму.", emailErr: "Вкажіть пошту — на неї прийде квитанція.", title: "Підтримати ПроМедіа", lead: "Ми — неприбуткова громадська організація. Ваша пожертва допомагає робити безкоштовні новини й сервіси для медіа.", once: "Разово", monthly: "Щомісяця", own: "Своя сума", currency: "грн", pay: "Підтримати", payMonthly: "Підтримувати щомісяця", note: "Платіж обробляє WayForPay: картка, Apple Pay, Google Pay.", noteMonthly: "Сума списуватиметься раз на місяць. Скасувати можна будь-коли за посиланням у листі від WayForPay.", terms: "Умови пожертви", min: "Мінімальна сума — 500 грн.", thanks: "Дякуємо за підтримку!", thanksText: "Платіж пройшов. Квитанцію WayForPay надішле на вашу пошту.", error: "Не вдалося відкрити оплату. Спробуйте ще раз.", close: "Закрити", per: "/міс" },
    en: { email: "Your email", emailNote: "For your receipt and updates about your donation. No spam.", emailErr: "Please enter your email for the receipt.", title: "Support ProMedia", lead: "We are a non-profit NGO. Your donation helps us keep our news and tools for media free.", once: "One-time", monthly: "Monthly", own: "Other amount", currency: "UAH", pay: "Donate", payMonthly: "Donate monthly", note: "Payments are processed by WayForPay: card, Apple Pay, Google Pay.", noteMonthly: "The amount will be charged once a month. You can cancel any time via the link in the WayForPay email.", terms: "Donation terms", min: "The minimum amount is UAH 500.", thanks: "Thank you for your support!", thanksText: "Your payment went through. WayForPay will email you a receipt.", error: "Could not open the payment form. Please try again.", close: "Close", per: "/mo" },
    de: { email: "Ihre E-Mail", emailNote: "Für Ihre Quittung und Infos zu Ihrer Spende. Kein Spam.", emailErr: "Bitte geben Sie Ihre E-Mail für die Quittung an.", title: "ProMedia unterstützen", lead: "Wir sind eine gemeinnützige NGO. Ihre Spende hilft, unsere Nachrichten und Tools für Medien kostenlos zu halten.", once: "Einmalig", monthly: "Monatlich", own: "Anderer Betrag", currency: "UAH", pay: "Spenden", payMonthly: "Monatlich spenden", note: "Die Zahlung wickelt WayForPay ab: Karte, Apple Pay, Google Pay.", noteMonthly: "Der Betrag wird einmal im Monat abgebucht. Kündigung jederzeit über den Link in der E-Mail von WayForPay.", terms: "Spendenbedingungen", min: "Mindestbetrag: 500 UAH.", thanks: "Danke für Ihre Unterstützung!", thanksText: "Die Zahlung ist eingegangen. WayForPay sendet Ihnen eine Quittung per E-Mail.", error: "Das Zahlungsformular konnte nicht geöffnet werden. Bitte versuchen Sie es erneut.", close: "Schließen", per: "/Monat" },
    pl: { email: "Twój e-mail", emailNote: "Wyślemy potwierdzenie i informacje o darowiźnie. Bez spamu.", emailErr: "Podaj e-mail, aby otrzymać potwierdzenie.", title: "Wesprzyj ProMedia", lead: "Jesteśmy organizacją non-profit. Twoja darowizna pomaga utrzymać bezpłatne wiadomości i narzędzia dla mediów.", once: "Jednorazowo", monthly: "Co miesiąc", own: "Inna kwota", currency: "UAH", pay: "Wesprzyj", payMonthly: "Wspieraj co miesiąc", note: "Płatność obsługuje WayForPay: karta, Apple Pay, Google Pay.", noteMonthly: "Kwota będzie pobierana raz w miesiącu. Możesz zrezygnować w każdej chwili przez link w e-mailu od WayForPay.", terms: "Warunki darowizny", min: "Minimalna kwota to 500 UAH.", thanks: "Dziękujemy za wsparcie!", thanksText: "Płatność przeszła. WayForPay wyśle potwierdzenie e-mailem.", error: "Nie udało się otworzyć płatności. Spróbuj ponownie.", close: "Zamknij", per: "/mies." },
    fr: { email: "Votre e-mail", emailNote: "Pour votre reçu et les infos sur votre don. Pas de spam.", emailErr: "Indiquez votre e-mail pour recevoir le reçu.", title: "Soutenir ProMedia", lead: "Nous sommes une ONG à but non lucratif. Votre don nous aide à garder nos actualités et outils pour les médias gratuits.", once: "Une fois", monthly: "Chaque mois", own: "Autre montant", currency: "UAH", pay: "Faire un don", payMonthly: "Donner chaque mois", note: "Le paiement est traité par WayForPay : carte, Apple Pay, Google Pay.", noteMonthly: "Le montant sera prélevé une fois par mois. Vous pouvez arrêter à tout moment via le lien dans l’e-mail de WayForPay.", terms: "Conditions du don", min: "Montant minimum : 500 UAH.", thanks: "Merci pour votre soutien !", thanksText: "Le paiement est passé. WayForPay vous enverra un reçu par e-mail.", error: "Impossible d’ouvrir le paiement. Veuillez réessayer.", close: "Fermer", per: "/mois" }
  };
  function langOf() {
    var l = (document.documentElement.lang || "uk").toLowerCase().slice(0, 2);
    return l === "uk" || T[l] ? l : (l === "cr" ? "en" : "en");
  }
  function offerUrl(lang) {
    return "https://promedia.report" + (lang === "uk" ? "" : "/en") + "/donation-offer/";
  }
  function track(name, data) { try { window.gtag && window.gtag("event", name, data || {}); } catch (e) {} }
  var widgetPromise;
  function loadWidget() {
    if (window.Wayforpay) return Promise.resolve();
    if (widgetPromise) return widgetPromise;
    widgetPromise = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.id = "widget-wfp-script"; s.src = WIDGET; s.async = true;
      s.onload = function () { res(); }; s.onerror = function () { widgetPromise = null; rej(new Error("widget")); };
      document.head.appendChild(s);
    });
    return widgetPromise;
  }
  var CSS = ".pmd-back{position:fixed;inset:0;z-index:2147483000;background:rgba(13,12,92,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Montserrat,Arial,sans-serif}" +
    ".pmd{position:relative;width:100%;max-width:440px;max-height:calc(100vh - 32px);overflow:auto;background:#fffdf8;color:#0d0c5c;border-radius:18px;padding:26px 24px 20px;box-shadow:0 24px 60px rgba(0,0,0,.25)}" +
    ".pmd h2{margin:0 0 8px;font-size:22px;line-height:1.2;font-weight:800}.pmd p{margin:0 0 14px;font-size:14.5px;line-height:1.5}" +
    ".pmd-x{position:absolute;top:10px;right:12px;width:36px;height:36px;border:0;background:transparent;font-size:26px;line-height:1;color:#0d0c5c;cursor:pointer;border-radius:50%}.pmd-x:hover{background:#f1ede3}" +
    ".pmd-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;background:#f1ede3;border-radius:999px;margin:0 0 14px}" +
    ".pmd-tabs button{border:0;border-radius:999px;padding:9px 10px;font:inherit;font-weight:700;font-size:14px;background:transparent;color:#0d0c5c;cursor:pointer}.pmd-tabs button[aria-pressed=true]{background:#0d0c5c;color:#fff}" +
    ".pmd-amounts{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:8px;margin:0 0 6px}" +
    ".pmd-amounts button{border:2px solid #ffd79a;background:#fff;border-radius:12px;padding:12px 6px;font:inherit;font-weight:800;font-size:16px;color:#0d0c5c;cursor:pointer}.pmd-amounts button[aria-pressed=true]{border-color:#ffac33;background:#fff3dc}" +
    ".pmd-own{display:flex;align-items:center;border:2px solid #ffd79a;border-radius:12px;background:#fff;padding:0 10px}.pmd-own.on{border-color:#ffac33;background:#fff3dc}" +
    ".pmd-own input{width:100%;min-width:0;border:0;background:transparent;font:inherit;font-weight:800;font-size:16px;color:#0d0c5c;padding:12px 4px;outline:0}.pmd-own span{font-size:13px;font-weight:700}" +
    ".pmd-mail{display:block;margin:12px 0 0}.pmd-mail input{width:100%;box-sizing:border-box;border:2px solid #ffd79a;border-radius:12px;padding:12px;font:inherit;font-size:16px;color:#0d0c5c;background:#fff;outline:0}.pmd-mail input:focus{border-color:#ffac33}.pmd-mail small{display:block;margin-top:5px;font-size:12px;color:#3a3a6e}" +
    ".pmd-err{min-height:18px;margin:2px 0 8px;font-size:13px;color:#b3261e}" +
    ".pmd-go{width:100%;border:0;border-radius:999px;padding:15px 18px;background:#ffac33;color:#0d0c5c;font:inherit;font-weight:800;font-size:17px;cursor:pointer}.pmd-go:hover{background:#e8901a;color:#fff}.pmd-go[disabled]{opacity:.6;cursor:wait}" +
    ".pmd-note{margin:12px 0 0!important;font-size:12.5px!important;color:#3a3a6e}.pmd-note a{color:inherit}" +
    ".pmd :focus-visible{outline:3px solid #ffac33;outline-offset:2px}";
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function open(opts) {
    opts = opts || {};
    var lang = langOf(), t = T[lang];
    var placement = opts.placement || "site";
    if (!document.getElementById("pmd-css")) { var st = el("style", { id: "pmd-css" }); st.textContent = CSS; document.head.appendChild(st); }
    var prevFocus = document.activeElement;
    var back = el("div", { class: "pmd-back" });
    var box = el("div", { class: "pmd", role: "dialog", "aria-modal": "true", "aria-labelledby": "pmd-title" });
    var x = el("button", { class: "pmd-x", type: "button", "aria-label": t.close }, "×");
    box.append(x, el("h2", { id: "pmd-title" }, t.title), el("p", null, t.lead));
    // За замовчуванням пропонуємо щомісячну пожертву (рішення Андрія, 29.12.2026).
    var monthly = opts.monthly !== false, amount = 500, own = false;
    var tabs = el("div", { class: "pmd-tabs", role: "group" });
    var bOnce = el("button", { type: "button" }, t.once), bMon = el("button", { type: "button" }, t.monthly);
    tabs.append(bMon, bOnce);
    var amounts = el("div", { class: "pmd-amounts", role: "group" });
    var a500 = el("button", { type: "button" }), a1000 = el("button", { type: "button" });
    var ownWrap = el("label", { class: "pmd-own" });
    var ownIn = el("input", { type: "number", inputmode: "numeric", min: String(MIN), step: "1", placeholder: t.own, "aria-label": t.own + ", " + t.currency });
    ownWrap.append(ownIn, el("span", null, t.currency));
    amounts.append(a500, a1000, ownWrap);
    var mailWrap = el("label", { class: "pmd-mail" });
    var mailIn = el("input", { type: "email", inputmode: "email", autocomplete: "email", required: "", placeholder: t.email, "aria-label": t.email });
    try { mailIn.value = localStorage.getItem("pmDonateEmail") || ""; } catch (e) {}
    mailWrap.append(mailIn, el("small", null, t.emailNote));
    var err = el("div", { class: "pmd-err", "aria-live": "polite" });
    var go = el("button", { class: "pmd-go", type: "button" });
    var note = el("p", { class: "pmd-note" });
    box.append(tabs, amounts, mailWrap, err, go, note);
    back.append(box);
    function render() {
      bOnce.setAttribute("aria-pressed", String(!monthly)); bMon.setAttribute("aria-pressed", String(monthly));
      var per = monthly ? t.per : "";
      a500.textContent = "500 " + t.currency + per; a1000.textContent = "1000 " + t.currency + per;
      a500.setAttribute("aria-pressed", String(!own && amount === 500)); a1000.setAttribute("aria-pressed", String(!own && amount === 1000));
      ownWrap.classList.toggle("on", own);
      var v = own ? Number(ownIn.value) : amount;
      go.textContent = (monthly ? t.payMonthly : t.pay) + (v >= MIN ? " · " + v + " " + t.currency : "");
      note.textContent = "";
      note.append(document.createTextNode((monthly ? t.noteMonthly : t.note) + " "));
      var a = el("a", { href: offerUrl(lang), target: "_blank", rel: "noopener" }, t.terms); note.append(a);
    }
    bOnce.onclick = function () { monthly = false; render(); };
    bMon.onclick = function () { monthly = true; render(); };
    a500.onclick = function () { own = false; amount = 500; err.textContent = ""; render(); };
    a1000.onclick = function () { own = false; amount = 1000; err.textContent = ""; render(); };
    ownIn.onfocus = function () { own = true; render(); };
    ownIn.oninput = function () { own = true; err.textContent = ""; render(); };
    function close() {
      document.removeEventListener("keydown", onKey);
      back.remove();
      try { prevFocus && prevFocus.focus(); } catch (e) {}
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    x.onclick = close;
    back.addEventListener("click", function (e) { if (e.target === back) close(); });
    document.addEventListener("keydown", onKey);
    function fallback() { close(); window.open(FALLBACK, "_blank", "noopener"); }
    function thanks() {
      box.textContent = "";
      var xx = el("button", { class: "pmd-x", type: "button", "aria-label": t.close }, "×"); xx.onclick = close;
      box.append(xx, el("h2", { id: "pmd-title" }, t.thanks), el("p", null, t.thanksText));
      var ok = el("button", { class: "pmd-go", type: "button" }, t.close); ok.onclick = close; box.append(ok); ok.focus();
    }
    go.onclick = function () {
      var v = own ? Math.round(Number(ownIn.value)) : amount;
      if (!(v >= MIN)) { err.textContent = t.min; ownIn.focus(); return; }
      var mail = (mailIn.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { err.textContent = t.emailErr; mailIn.focus(); return; }
      try { localStorage.setItem("pmDonateEmail", mail); } catch (e) {}
      go.disabled = true; err.textContent = "";
      track("donate_start", { placement: placement, amount: v, monthly: monthly });
      Promise.all([
        fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ amount: v, monthly: monthly, lang: lang, email: mail }) })
          .then(function (r) { if (!r.ok) throw new Error("api " + r.status); return r.json(); }),
        loadWidget()
      ]).then(function (res) {
        go.disabled = false;
        back.style.display = "none";
        var wfp = new window.Wayforpay();
        wfp.run(res[0].params,
          function () { track("donate_success", { placement: placement, amount: v, monthly: monthly }); back.style.display = ""; thanks(); },
          function () { back.style.display = ""; },
          function () { back.style.display = ""; });
        window.addEventListener("message", function onMsg(e) {
          if (e.data === "WfpWidgetEventClose") { window.removeEventListener("message", onMsg); if (back.isConnected && back.style.display === "none") back.style.display = ""; }
        });
      }).catch(function () {
        go.disabled = false;
        fallback();
      });
    };
    render();
    document.body.appendChild(back);
    a500.focus();
  }
  window.PMDonate = { open: open, fallbackUrl: FALLBACK };
})();
