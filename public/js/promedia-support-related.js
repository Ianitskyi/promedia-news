// «Куди ще звернутися» під новиною-можливістю (рішення Андрія Яніцького, 13.12.2026).
// Бере потреби можливості (data-needs, render.js виводить їх із тегів) і показує 3 організації з довідника
// /data/support-orgs.json, які допомагають із тим самим. Якщо потреб немає — три організації з найширшою допомогою.
(() => {
  const box = document.getElementById("pm-support-related");
  if (!box) return;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const needs = (box.dataset.needs || "").split(" ").filter(Boolean);
  fetch("/data/support-orgs.json").then(r => r.json()).then(d => {
    const label = Object.fromEntries(d.needs.map(n => [n.id, n.label]));
    const score = o => needs.length ? o.needs.filter(n => needs.includes(n)).length : o.needs.length;
    const orgs = d.orgs.filter(o => score(o) > 0).sort((a, b) => score(b) - score(a)).slice(0, 3);
    if (!orgs.length) return;
    box.querySelector(".sf-orgs").innerHTML = orgs.map(o => `
      <article class="sf-card">
        <h3>${esc(o.name)}</h3>
        <p>${esc(o.about)}</p>
        <div class="sf-tags">${o.needs.filter(n => label[n] && (!needs.length || needs.includes(n))).slice(0, 4).map(n => `<span class="sf-tag sf-tag--hit">${esc(label[n])}</span>`).join("")}</div>
        ${o.contact ? `<p class="sf-contact">${esc(o.contact)}</p>` : ""}
        <a class="sf-more" href="${esc(o.url)}" target="_blank" rel="noopener">Детальніше на сайті ↗</a>
      </article>`).join("");
    if (needs.length) {
      const more = box.querySelector(".support-related-more a");
      if (more) more.href += "#" + encodeURIComponent(needs[0]);
    }
    box.hidden = false;
  }).catch(() => {});
})();
