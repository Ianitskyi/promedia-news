// Виправлення назв міст та імен застосовуємо лише до тексту, а не до адрес: інакше посилання на кшталт
// …/Blackout_in_Kyiv.jpg стає «…_Kijów.jpg», перестає відкриватися, і переклад бракується як «links lost»
// (випадок з передруком The Fix, 13.12.2026).
const URL_RE = /((?:https?:\/\/|\]\()\S+)/g;

export function outsideUrls(text, fix) {
  return String(text || "").split(URL_RE).map((part, i) => (i % 2 ? part : fix(part))).join("");
}
