/* ProMedia December snow (owner, 2026-12-03): a light seasonal snowfall on every
   promedia.report page, December only (Kyiv time). Purely decorative: a canvas
   overlay that never catches clicks, skips admin pages, respects
   prefers-reduced-motion, pauses in background tabs and stops by itself after
   ~30 seconds so it doesn't distract from reading. */
(function () {
  "use strict";
  if (window.__pmSnow) return;
  window.__pmSnow = true;

  try {
    const month = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Kyiv", month: "numeric" }).format(new Date());
    if (month !== "12" && !/[?&]snow=1\b/.test(location.search)) return;
  } catch (e) {
    if (new Date().getMonth() !== 11) return;
  }
  if (/^\/admin\b/.test(location.pathname)) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const DURATION = 30000; // new flakes stop spawning after this; the rest finish falling
  const start = () => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000";
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) { canvas.remove(); return; }

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const max = w < 768 ? 22 : 45;
    const flakes = [];
    const spawn = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * -h * 0.6 : -10,
      r: 1.6 + Math.random() * 2.8,
      vy: 0.35 + Math.random() * 0.75,
      drift: Math.random() * Math.PI * 2,
      sway: 0.2 + Math.random() * 0.5,
      a: 0.55 + Math.random() * 0.4
    });
    for (let i = 0; i < max; i++) flakes.push(spawn(true));

    const t0 = performance.now();
    let last = t0, raf = 0;
    const frame = (now) => {
      const dt = Math.min((now - last) / 16.7, 3);
      last = now;
      const spawning = now - t0 < DURATION;
      ctx.clearRect(0, 0, w, h);
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.drift += 0.012 * dt;
        f.y += f.vy * dt;
        f.x += Math.sin(f.drift) * f.sway * dt;
        if (f.y > h + 10) {
          if (spawning) flakes[i] = spawn(false); else flakes.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(196,212,242," + f.a + ")"; // icy blue reads on both navy and cream
        ctx.shadowColor = "rgba(13,12,92,.5)"; // soft navy rim keeps flakes visible on white pages
        ctx.shadowBlur = 3;
        ctx.fill();
      }
      if (flakes.length) raf = requestAnimationFrame(frame);
      else { window.removeEventListener("resize", resize); canvas.remove(); }
    };
    raf = requestAnimationFrame(frame);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (canvas.isConnected) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
