/* =========================================================
   mono-particles.js — floating ink specks + sparkles for the
   Hermes section (06). Colour follows the section's scroll
   progress: red while it enters, white once it's monochrome
   (same timing as the CSS "drain").
   - Pointer pushes nearby particles away (desktop).
   - Runs only while the section is on screen and the tab is visible.
   - Reduced motion: one static frame, no movement.
   ========================================================= */
(function () {
  const section = document.querySelector("[data-mono-particles]");
  if (!section) return;
  const canvas = document.createElement("canvas");
  canvas.className = "mono__particles";
  canvas.setAttribute("aria-hidden", "true");
  section.prepend(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RED = [227, 32, 61], WHITE = [255, 255, 255];
  let W = 0, H = 0, dpr = 1, parts = [];
  const pointer = { x: -1e4, y: -1e4 };

  function make() {
    const r = Math.random();
    const sparkle = r < 0.12;
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      s: sparkle ? 5 + Math.random() * 6 : 0.8 + Math.random() * 2.6, // size
      sparkle,
      vy: -(6 + Math.random() * 18),   // px/s upward
      sway: 6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      a: 0.35 + Math.random() * 0.6,   // alpha
      ox: 0, oy: 0, ovx: 0, ovy: 0,     // pointer push offset (spring)
    };
  }

  function resize() {
    const rect = section.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.min(160, Math.round((W * H) / 8500));
    while (parts.length < want) parts.push(make());
    parts.length = want;
  }

  // 0 = just entering (red) → 1 = monochrome (white); mirrors the CSS animation range
  function progress() {
    const r = section.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = (vh - r.top) / vh; // section top: bottom of screen → top of screen
    return Math.max(0, Math.min(1, p));
  }

  function sparkle(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y);
    ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y);
    ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.fill();
  }

  let t0 = performance.now(), last = t0;
  function draw(now, dt) {
    const t = (now - t0) / 1000;
    const p = reduceMotion ? 1 : progress();
    const c = RED.map((v, i) => Math.round(v + (WHITE[i] - v) * p));
    ctx.clearRect(0, 0, W, H);
    for (const q of parts) {
      if (dt) {
        q.y += q.vy * dt;
        if (q.y < -12) { q.y = H + 12; q.x = Math.random() * W; }
        // pointer push: spring the offset toward a repel target
        const px = q.x + q.ox, py = q.y + q.oy;
        const dx = px - pointer.x, dy = py - pointer.y;
        const d2 = dx * dx + dy * dy, R = 120;
        let tx = 0, ty = 0;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 46;
          tx = (dx / d) * f; ty = (dy / d) * f;
        }
        q.ovx += (tx - q.ox) * 90 * dt; q.ovy += (ty - q.oy) * 90 * dt;
        q.ovx *= Math.exp(-12 * dt); q.ovy *= Math.exp(-12 * dt);
        q.ox += q.ovx * dt; q.oy += q.ovy * dt;
      }
      const x = q.x + q.ox + Math.sin(t * 0.6 + q.phase) * q.sway;
      const y = q.y + q.oy;
      const tw = q.sparkle ? 0.55 + 0.45 * Math.sin(t * 2.2 + q.phase) : 1; // sparkles twinkle
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${q.a * tw})`;
      if (q.sparkle) sparkle(x, y, q.s * (0.8 + 0.2 * tw));
      else { ctx.beginPath(); ctx.arc(x, y, q.s, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  let raf = 0, visible = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    draw(now, dt);
    raf = requestAnimationFrame(frame);
  }
  const play = () => {
    if (raf || !visible || document.hidden || reduceMotion) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  resize();
  draw(performance.now(), 0);
  new ResizeObserver(() => { resize(); draw(performance.now(), 0); }).observe(section);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : stop(); }).observe(section);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    section.addEventListener("pointermove", (e) => {
      const r = section.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
    }, { passive: true });
    section.addEventListener("pointerleave", () => { pointer.x = pointer.y = -1e4; });
  }
})();
