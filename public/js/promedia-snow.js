/* ProMedia December snow (owner, 2026-12-03): a light seasonal snowfall on every
   promedia.report page, December only (Kyiv time). Purely decorative: a canvas
   overlay that never catches clicks, skips admin pages, respects
   prefers-reduced-motion, pauses in background tabs and stops by itself after
   ~30 seconds so it doesn't distract from reading.
   Shake (owner, 2026-12-04): shaking the phone throws in an extra burst of
   flakes, even after the snowfall has stopped. Works where the browser gives
   motion data without asking (Android).
   iOS Safari (owner, 2026-12-04): motion needs permission from a tap, so iPhones
   get a small snowflake button; a tap throws snow and asks for motion access. */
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
  const BURST = 35;       // flakes added per shake
  const CAP = 160;        // never more than this on screen at once

  let canvas = null, ctx = null, raf = 0, last = 0, t0 = 0;
  let w = 0, h = 0, dpr = 1, wind = 0;
  const flakes = [];

  const resize = () => {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const spawn = (anywhere, burst) => ({
    x: Math.random() * w,
    // a shake burst appears right away in the top half; the regular fall starts above the screen
    y: burst ? Math.random() * h * 0.55 - 20 : anywhere ? Math.random() * -h * 0.6 : -10,
    r: 1.6 + Math.random() * (burst ? 3.4 : 2.8),
    vy: (burst ? 0.6 : 0.35) + Math.random() * 0.75,
    drift: Math.random() * Math.PI * 2,
    sway: 0.2 + Math.random() * 0.5,
    a: 0.55 + Math.random() * 0.4
  });

  const frame = (now) => {
    const dt = Math.min((now - last) / 16.7, 3);
    last = now;
    const spawning = now - t0 < DURATION;
    wind *= Math.pow(0.96, dt); // a shake gust dies down over ~1–2 s
    ctx.clearRect(0, 0, w, h);
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.drift += 0.012 * dt;
      f.y += f.vy * dt;
      f.x += (Math.sin(f.drift) * f.sway + wind) * dt;
      if (f.y > h + 10) {
        if (spawning && !f.extra) flakes[i] = spawn(false); else flakes.splice(i, 1);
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
    else stop();
  };

  const ensureRunning = () => {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000";
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    if (!ctx) { canvas.remove(); canvas = null; return; }
    resize();
    window.addEventListener("resize", resize, { passive: true });
    last = performance.now();
    if (!document.hidden) raf = requestAnimationFrame(frame);
  };

  function stop() {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    if (canvas) canvas.remove();
    canvas = null; ctx = null;
  }

  const start = () => {
    t0 = performance.now();
    ensureRunning();
    if (!canvas) return;
    const max = w < 768 ? 22 : 45;
    for (let i = 0; i < max; i++) flakes.push(spawn(true));

    document.addEventListener("visibilitychange", () => {
      if (!canvas) return;
      if (document.hidden) cancelAnimationFrame(raf);
      else { last = performance.now(); raf = requestAnimationFrame(frame); }
    });

    // Shake → burst. Android gives motion data straight away. iOS Safari only after
    // DeviceMotionEvent.requestPermission(), which must come from a tap, so there
    // we show a small snowflake button: tapping it throws snow and asks for access.
    if (!window.DeviceMotionEvent) return;
    let px = null, py = null, pz = null, lastShake = 0, gotMotion = false;
    const onMotion = (e) => {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null) return;
      gotMotion = true;
      if (px !== null) {
        const dx = g.x - px, dy = g.y - py, dz = g.z - pz;
        const jolt = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
        const now = performance.now();
        if (jolt > 28 && now - lastShake > 500 && !document.hidden) {
          lastShake = now;
          burst(-dx * 0.12);
        }
      }
      px = g.x; py = g.y; pz = g.z;
    };
    window.addEventListener("devicemotion", onMotion, { passive: true });

    const ask = DeviceMotionEvent.requestPermission;
    const touch = (navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window;
    if (typeof ask !== "function" || !touch) return;
    let stored = null;
    try { stored = localStorage.getItem("pmSnowMotion"); } catch (e) {}
    if (stored === "denied") return;

    const request = () => ask.call(DeviceMotionEvent).then((state) => {
      try { localStorage.setItem("pmSnowMotion", state); } catch (e) {}
      return state;
    }).catch(() => "error");

    // Give Android a moment to deliver motion data; only then decide we need permission.
    setTimeout(() => {
      if (gotMotion) return;
      if (stored === "granted") {
        // Already allowed on an earlier page: Safari still wants a tap, but shows no prompt.
        document.addEventListener("touchend", request, { once: true, passive: true });
        return;
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "\u2744";
      const label = "\u0411\u0456\u043b\u044c\u0448\u0435 \u0441\u043d\u0456\u0433\u0443"; // "Більше снігу", escaped so page encoding can't garble it
      btn.setAttribute("aria-label", label);
      btn.title = label;
      // z-index below the analytics consent banner (2147481500) so the button never covers «Добре».
      btn.style.cssText = "position:fixed;left:calc(12px + env(safe-area-inset-left));bottom:calc(12px + env(safe-area-inset-bottom));" +
        "z-index:2147481400;width:40px;height:40px;border-radius:50%;border:1px solid rgba(196,212,242,.6);" +
        "background:rgba(13,12,92,.85);color:#dfe8fb;font-size:20px;line-height:1;padding:0;cursor:pointer;" +
        "box-shadow:0 2px 8px rgba(0,0,0,.25);-webkit-tap-highlight-color:transparent";
      btn.addEventListener("click", () => {
        burst((Math.random() - 0.5) * 3);
        request().then((state) => { if (state === "granted" || state === "denied") btn.remove(); });
      });
      document.body.appendChild(btn);
    }, 1500);
  };

  const burst = (gust) => {
    ensureRunning();
    if (!canvas) return;
    wind = Math.max(-2.5, Math.min(2.5, gust)); // flakes swirl the way the phone moved
    const room = Math.max(0, CAP - flakes.length);
    for (let i = 0; i < Math.min(BURST, room); i++) {
      const f = spawn(true, true);
      f.extra = true;
      flakes.push(f);
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
