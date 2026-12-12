// «Куди звернутися» у розділі «Можливості» (рішення Андрія Яніцького, 13.12.2026).
// Людина позначає потреби — бачить відкриті можливості з відповідними тегами і організації,
// які з цим допомагають. Дані організацій — /data/support-orgs.json (оновлюємо раз на три місяці).
// Можливості фільтруються за атрибутом data-needs на .mosaic-cell (render.js бере його з тегів новини).
(() => {
  const root = document.getElementById("pm-support-finder");
  if (!root) return;
  const grid = document.querySelector(".practice-home .restored-feed");
  const cells = grid ? [...grid.children].filter(c => c.classList.contains("mosaic-cell")) : [];
  const KEY = "pm-support-needs";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let data = null;
  let sel = new Set();
  try { (JSON.parse(localStorage.getItem(KEY)) || []).forEach(x => sel.add(x)); } catch (_) {}

  function draw() {
    const label = Object.fromEntries(data.needs.map(n => [n.id, n.label]));
    sel = new Set([...sel].filter(x => label[x]));
    root.querySelector(".sf-chips").innerHTML = data.needs.map(n =>
      `<button type="button" class="sf-chip" data-id="${esc(n.id)}" aria-pressed="${sel.has(n.id)}">${esc(n.label)}</button>`).join("");
    root.querySelector(".sf-reset").hidden = !sel.size;

    // Можливості: прибираємо з сітки ті, що не підходять (мозаїка рахує позиції лише видимих дітей).
    if (grid) {
      let shown = 0;
      for (const cell of cells) {
        const needs = (cell.dataset.needs || "").split(" ").filter(Boolean);
        const ok = !sel.size || needs.some(n => sel.has(n));
        if (ok) { grid.appendChild(cell); shown++; } else cell.remove();
      }
      const empty = document.getElementById("sf-opps-empty");
      if (empty) empty.hidden = !(sel.size && !shown);
      window.dispatchEvent(new Event("resize"));
    }

    const score = o => o.needs.filter(n => sel.has(n)).length;
    const orgs = sel.size ? data.orgs.filter(score).sort((a, b) => score(b) - score(a)) : data.orgs;
    document.querySelector(".sf-orgs-title").textContent = sel.size ? "Вам можуть допомогти" : "Організації, які допомагають постійно";
    document.querySelector(".sf-orgs").innerHTML = orgs.length ? orgs.map(o => `
      <article class="sf-card">
        <h3>${esc(o.name)}</h3>
        <p>${esc(o.about)}</p>
        <div class="sf-tags">${o.needs.map(n => `<span class="sf-tag${sel.has(n) ? " sf-tag--hit" : ""}">${esc(label[n])}</span>`).join("")}</div>
        ${o.contact ? `<p class="sf-contact">${esc(o.contact)}</p>` : ""}
        <a class="sf-more" href="${esc(o.url)}" target="_blank" rel="noopener">Детальніше на сайті ↗</a>
      </article>`).join("") : `<p class="sf-empty">Для цього поєднання потреб організацій немає. Спробуйте зняти одну з позначок.</p>`;
    try { localStorage.setItem(KEY, JSON.stringify([...sel])); } catch (_) {}
  }

  document.addEventListener("click", e => {
    const chip = e.target.closest(".sf-chip");
    if (chip) { const id = chip.dataset.id; sel.has(id) ? sel.delete(id) : sel.add(id); draw(); return; }
    if (e.target.closest(".sf-reset")) { sel.clear(); draw(); }
  });

  fetch("/data/support-orgs.json").then(r => r.json()).then(d => {
    data = d;
    const hash = decodeURIComponent(location.hash.slice(1));
    if (d.needs.some(n => n.id === hash)) sel = new Set([hash]);
    document.querySelector(".sf-updated").textContent = `Довідник організацій оновлено ${d.updated.split("-").reverse().join(".")}. Описи — з їхніх сайтів; умови можуть змінюватися, тож перевіряйте деталі за посиланням.`;
    root.hidden = false;
    const orgsBox = document.getElementById("pm-support-orgs");
    if (orgsBox) orgsBox.hidden = false;
    draw();
  }).catch(() => {});
})();
