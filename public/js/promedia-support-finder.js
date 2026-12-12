// «Що вам потрібно?» у розділі «Можливості» (рішення Андрія Яніцького, 13.12.2026).
// Сім груп допомоги (гроші, безпека, юрист, психолог, ментор чи тренер, техніка, простір) — у кожній
// випадний список конкретних потреб. Обрані потреби фільтрують відкриті можливості (data-needs на
// .mosaic-cell, render.js бере його з тегів новини) і довідник організацій (/data/support-orgs.json).
(() => {
  const root = document.getElementById("pm-support-finder");
  if (!root) return;
  const grid = document.querySelector(".practice-home .restored-feed");
  const cells = grid ? [...grid.children].filter(c => c.classList.contains("mosaic-cell")) : [];
  const KEY = "pm-support-needs";
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let data, label = {}, openGroup = null, sel = new Set();
  try { (JSON.parse(localStorage.getItem(KEY)) || []).forEach(x => sel.add(x)); } catch (_) {}

  const inGroup = g => data.needs.filter(n => n.group === g);

  function drawControls() {
    root.querySelector(".sf-groups").innerHTML = data.groups.map(g => {
      const n = inGroup(g.id).filter(x => sel.has(x.id)).length;
      return `<button type="button" class="sf-group" data-group="${esc(g.id)}" aria-expanded="${openGroup === g.id}" aria-controls="sf-panel">${esc(g.label)}${n ? ` <span class="sf-count">${n}</span>` : ""}<span class="sf-caret" aria-hidden="true">▾</span></button>`;
    }).join("");
    const panel = root.querySelector(".sf-panel");
    panel.hidden = !openGroup;
    if (openGroup) {
      const items = inGroup(openGroup);
      const all = items.every(n => sel.has(n.id));
      panel.innerHTML = `<label class="sf-opt sf-opt--all"><input type="checkbox" data-all="${esc(openGroup)}"${all ? " checked" : ""}> Усе в цій групі</label>` +
        items.map(n => `<label class="sf-opt"><input type="checkbox" data-need="${esc(n.id)}"${sel.has(n.id) ? " checked" : ""}> ${esc(n.label)}</label>`).join("");
    }
    root.querySelector(".sf-picked").innerHTML = [...sel].map(id =>
      `<button type="button" class="sf-pick" data-remove="${esc(id)}" aria-label="Прибрати: ${esc(label[id])}">${esc(label[id])} <span aria-hidden="true">×</span></button>`).join("") +
      (sel.size ? `<button type="button" class="sf-reset">Скинути все</button>` : "");
  }

  function drawResults() {
    if (grid) {
      let shown = 0;
      for (const cell of cells) {
        const needs = (cell.dataset.needs || "").split(" ").filter(Boolean);
        if (!sel.size || needs.some(n => sel.has(n))) { grid.appendChild(cell); shown++; } else cell.remove();
      }
      const empty = $("#sf-opps-empty");
      if (empty) empty.hidden = !(sel.size && !shown);
      window.dispatchEvent(new Event("resize"));
    }
    const score = o => o.needs.filter(n => sel.has(n)).length;
    const orgs = sel.size ? data.orgs.filter(score).sort((a, b) => score(b) - score(a)) : data.orgs;
    $(".sf-orgs-title").textContent = sel.size ? "Вам можуть допомогти" : "Організації, які допомагають постійно";
    $(".sf-orgs").innerHTML = orgs.length ? orgs.map(o => `
      <article class="sf-card">
        <h3>${esc(o.name)}</h3>
        <p>${esc(o.about)}</p>
        <div class="sf-tags">${o.needs.filter(n => label[n]).map(n => `<span class="sf-tag${sel.has(n) ? " sf-tag--hit" : ""}">${esc(label[n])}</span>`).join("")}</div>
        ${o.contact ? `<p class="sf-contact">${esc(o.contact)}</p>` : ""}
        <a class="sf-more" href="${esc(o.url)}" target="_blank" rel="noopener">Детальніше на сайті ↗</a>
      </article>`).join("") : `<p class="sf-empty">Для цього поєднання потреб організацій немає. Спробуйте зняти одну з позначок.</p>`;
    try { localStorage.setItem(KEY, JSON.stringify([...sel])); } catch (_) {}
  }

  const draw = () => { drawControls(); drawResults(); };

  root.addEventListener("click", e => {
    const g = e.target.closest(".sf-group");
    if (g) { openGroup = openGroup === g.dataset.group ? null : g.dataset.group; drawControls(); return; }
    const r = e.target.closest("[data-remove]");
    if (r) { sel.delete(r.dataset.remove); draw(); return; }
    if (e.target.closest(".sf-reset")) { sel.clear(); openGroup = null; draw(); }
  });
  root.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.need) t.checked ? sel.add(t.dataset.need) : sel.delete(t.dataset.need);
    if (t.dataset.all) inGroup(t.dataset.all).forEach(n => t.checked ? sel.add(n.id) : sel.delete(n.id));
    draw();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && openGroup) { openGroup = null; drawControls(); } });
  document.addEventListener("click", e => { if (openGroup && !e.composedPath().includes(root)) { openGroup = null; drawControls(); } });

  fetch("/data/support-orgs.json").then(r => r.json()).then(d => {
    data = d;
    label = Object.fromEntries(d.needs.map(n => [n.id, n.label]));
    sel = new Set([...sel].filter(x => label[x]));
    const hash = decodeURIComponent(location.hash.slice(1));
    if (label[hash]) sel = new Set([hash]);
    else if (d.groups.some(g => g.id === hash)) sel = new Set(inGroup(hash).map(n => n.id));
    $(".sf-updated").textContent = `Довідник організацій оновлено ${d.updated.split("-").reverse().join(".")}. Описи — з їхніх сайтів; умови можуть змінюватися, тож перевіряйте деталі за посиланням.`;
    root.hidden = false;
    const box = $("#pm-support-orgs");
    if (box) box.hidden = false;
    draw();
  }).catch(() => {});
})();
