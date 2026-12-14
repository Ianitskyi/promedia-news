// «Куди ще звернутися» під новиною-можливістю (рішення Андрія Яніцького, 13.12.2026).
// Бере потреби можливості (data-needs, render.js виводить їх із тегів) і показує 3 організації з довідника
// /data/support-orgs.json (картки — з Медіабрендів), які допомагають із тим самим. Якщо потреб немає — три організації з найширшою допомогою.
(() => {
  const box = document.getElementById("pm-support-related");
  if (!box) return;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const needs = (box.dataset.needs || "").split(" ").filter(Boolean);

  // Картка організації = картка медіабренду: логотип у кружечку, назва з посиланням на досьє, опис допомоги
  // з досьє (поле support). Окремого довідника організацій немає (рішення Андрія Яніцького, 15.12.2026).
  const BR = "https://brands.promedia.report";
  const card = (o, b, tags) => `
      <article class="sf-card">
        <div class="sf-head">
          <a class="sf-logo" href="${esc(b.url)}" aria-hidden="true" tabindex="-1"><span>${esc(b.mono)}</span><img src="${BR}/logo/${esc(b.slug)}" alt="" loading="lazy" onerror="this.remove()"></a>
          <div><h3><a href="${esc(b.url)}">${esc(b.name.uk)}</a></h3><p class="sf-type">${esc(b.type.uk)}</p></div>
        </div>
        <p>${esc(b.support.uk)}</p>
        <div class="sf-tags">${tags}</div>
        ${o.contact ? `<p class="sf-contact">${esc(o.contact)}</p>` : ""}
        <p class="sf-links"><a href="${esc(b.url)}">Досьє в Медіабрендах</a>${b.support.url || b.website ? ` · <a href="${esc(b.support.url || b.website)}" target="_blank" rel="noopener">Сайт ↗</a>` : ""}</p>
      </article>`;
  Promise.all(["/data/support-orgs.json", "/data/support-brands.json"].map(u => fetch(u).then(r => r.json()))).then(([d, sb]) => {
    const brands = Object.fromEntries(sb.brands.map(b => [b.slug, b]));
    d.orgs = d.orgs.filter(o => brands[o.brand]);
    const label = Object.fromEntries(d.needs.map(n => [n.id, n.label]));
    const score = o => needs.length ? o.needs.filter(n => needs.includes(n)).length : o.needs.length;
    const orgs = d.orgs.filter(o => score(o) > 0).sort((a, b) => score(b) - score(a)).slice(0, 3);
    if (!orgs.length) return;
    box.querySelector(".sf-orgs").innerHTML = orgs.map(o => card(o, brands[o.brand], o.needs.filter(n => label[n] && (!needs.length || needs.includes(n))).slice(0, 4).map(n => `<span class="sf-tag sf-tag--hit">${esc(label[n])}</span>`).join(""))).join("");
    if (needs.length) {
      const more = box.querySelector(".support-related-more a");
      if (more) more.href += "#" + encodeURIComponent(needs[0]);
    }
    box.hidden = false;
  }).catch(() => {});
})();
