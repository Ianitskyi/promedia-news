// Виправлення назв міст та імен застосовуємо лише до тексту, а не до адрес: інакше посилання на кшталт
// …/Blackout_in_Kyiv.jpg стає «…_Kijów.jpg», перестає відкриватися, і переклад бракується як «links lost»
// (випадок з передруком The Fix, 13.12.2026).
const URL_RE = /((?:https?:\/\/|\]\()\S+)/g;

export function outsideUrls(text, fix) {
  return String(text || "").split(URL_RE).map((part, i) => (i % 2 ? part : fix(part))).join("");
}

// «Труха» латиницею — Truexa, як вона пише себе сама (truexa.com, @truexanewsua), а не Trukha чи Truha
// (правка Андрія Яніцького, 29.12.2026). Викликати лише для тексту поза адресами посилань (outsideUrls).
export function fixTruexa(part) {
  return part
    .replace(/トルハ・ウクライナ/g, "Truexa Ukraina")
    .replace(/トルハ/g, "Truexa")
    .replace(/Tru(?:kh|h|ch)a(?![a-z]{3,})/g, "Truexa")
    .replace(/Tru(?:kh|h|ch)y(?![a-z])/g, "Truexy");
}
