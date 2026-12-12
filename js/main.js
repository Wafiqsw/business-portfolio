/* =========================================================
   main.js — UI behaviour (nav, drawer, reveal, tilt, form)
   Loaded in <head> without defer so `.js` is set before paint
   (prevents reveal elements flashing visible then hiding).
   ========================================================= */
document.documentElement.classList.add("js");

/* Always open at the top on load/refresh: don't let the browser restore the
   old scroll position, and drop any #section left in the URL by nav links
   (otherwise a refresh jumps straight back down to it). */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash) history.replaceState(null, "", location.pathname + location.search);
const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
toTop();
window.addEventListener("DOMContentLoaded", toTop, { once: true });
window.addEventListener("load", toTop, { once: true });

const t = (key, vars) => (window.I18N ? window.I18N.t(key, vars) : key);

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

document.addEventListener("DOMContentLoaded", () => {
  initExpiry();
  initYear();
  initNav();
  initDrawer();
  initReveal();
  if (finePointer && !prefersReducedMotion) initTilt();
  initWhatsApp();
  initBear();
  initTerm();
  initCarousel();
  if (!prefersReducedMotion) initFloat3d();
});

/* ---------- Footer year ---------- */
function initYear() {
  const el = document.querySelector("[data-year]");
  if (el) el.textContent = new Date().getFullYear();
}

/* ---------- Nav background on scroll ---------- */
function initNav() {
  const nav = document.querySelector("[data-nav]");
  if (!nav) return;
  const update = () => nav.classList.toggle("is-scrolled", window.scrollY > 12);
  update();
  window.addEventListener("scroll", update, { passive: true });
}

/* ---------- Mobile drawer (bottom sheet, swipe to dismiss) ---------- */
function initDrawer() {
  const drawer = document.querySelector("[data-drawer]");
  const burger = document.querySelector("[data-burger]");
  if (!drawer || !burger) return;
  const panel = drawer.querySelector(".drawer__panel");

  const open = () => {
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    burger.setAttribute("aria-expanded", "true");
    document.body.classList.add("is-locked");
  };
  const close = () => {
    panel.style.transform = "";
    panel.style.transition = "";
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    burger.setAttribute("aria-expanded", "false");
    document.body.classList.remove("is-locked");
  };

  burger.addEventListener("click", () => (drawer.classList.contains("is-open") ? close() : open()));
  drawer.querySelectorAll("[data-drawer-close]").forEach((el) => el.addEventListener("click", close));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("is-open")) close();
  });
  // Close if viewport grows to desktop
  window.matchMedia("(min-width: 860px)").addEventListener("change", (e) => e.matches && close());

  // Swipe down to dismiss — distance OR velocity (a quick flick is enough)
  let startY = 0;
  let startT = 0;
  let dy = 0;
  let dragging = false;

  panel.addEventListener("pointerdown", (e) => {
    if (dragging || e.target.closest("a, button")) return; // ignore extra touches & taps on links
    dragging = true;
    startY = e.clientY;
    startT = performance.now();
    dy = 0;
    panel.setPointerCapture(e.pointerId);
    panel.style.transition = "none";
  });

  panel.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const raw = e.clientY - startY;
    // friction when dragging upward instead of a hard stop
    dy = raw < 0 ? -Math.sqrt(-raw) * 2 : raw;
    panel.style.transform = `translateY(${dy}px)`;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    const velocity = Math.abs(dy) / (performance.now() - startT);
    panel.style.transition = "";
    if (dy > 90 || (dy > 10 && velocity > 0.11)) {
      close();
    } else {
      panel.style.transform = "";
    }
  };
  panel.addEventListener("pointerup", endDrag);
  panel.addEventListener("pointercancel", endDrag);
}

/* ---------- Scroll reveal with short, non-uniform stagger ---------- */
function initReveal() {
  const items = document.querySelectorAll("[data-reveal]");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }

  // Stagger siblings that share a parent: 0, 60, 110, 150, 180…
  const groups = new Map();
  items.forEach((el) => {
    const parent = el.parentElement;
    const i = groups.get(parent) ?? 0;
    groups.set(parent, i + 1);
    const delay = Math.round(60 * i - 5 * i * (i - 1));
    el.style.setProperty("--d", `${Math.max(0, Math.min(delay, 240))}ms`);
  });

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.1 }
  );
  items.forEach((el) => io.observe(el));
}

/* ---------- 3D tilt on service cards (spring-ish lerp) ---------- */
function initTilt() {
  document.querySelectorAll("[data-tilt]").forEach((card) => {
    let targetX = 0, targetY = 0, curX = 0, curY = 0;
    let raf = 0;

    const tick = () => {
      curX += (targetX - curX) * 0.12;
      curY += (targetY - curY) * 0.12;
      card.style.transform = `rotateX(${curY.toFixed(2)}deg) rotateY(${curX.toFixed(2)}deg)`;
      if (Math.abs(targetX - curX) > 0.01 || Math.abs(targetY - curY) > 0.01) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      targetX = (px - 0.5) * 10;
      targetY = (0.5 - py) * 10;
      card.style.setProperty("--mx", `${px * 100}%`);
      card.style.setProperty("--my", `${py * 100}%`);
      kick();
    });
    card.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
      kick();
    });
  });
}

/* ---------- WhatsApp links: one tap, ready-made message per service ----------
   Number comes from data-wa on the contact section (single source).
   Any link with data-wa-service or data-service="web|video|deploy|free|other"
   opens WhatsApp with that service's message, in the current language. */
function initWhatsApp() {
  const raw = document.querySelector("[data-wa]")?.dataset.wa;
  if (!raw) return;
  // the number is stored base64-encoded and only decoded at click time, so it
  // never appears as text, in hrefs or in the hover status bar
  let number = "";
  try { number = atob(raw); } catch { return; }
  const urlFor = (service) => `https://wa.me/${number}?text=${encodeURIComponent(t(`wa.msg.${service}`))}`;

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-wa-service], a[data-service]");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    window.open(urlFor(a.dataset.waService || a.dataset.service), "_blank", "noopener");
    toast(t("toast.opening"));
  });
}

/* ---------- Bear mascot 🐻 ---------- */
function initBear() {
  const bear = document.querySelector("[data-bear]");
  if (!bear) return;
  const eyes = bear.querySelector("[data-bear-eyes]");
  const card = bear.closest(".free__card");

  const replay = (cls, ms) => {
    if (prefersReducedMotion) return;
    bear.classList.remove(cls);
    void bear.offsetWidth; // restart animation
    bear.classList.add(cls);
    clearTimeout(bear[`_${cls}`]);
    bear[`_${cls}`] = setTimeout(() => bear.classList.remove(cls), ms);
  };
  const wave = () => replay("is-waving", 900);

  // Wave hello once, right after the bear peeks up
  if (card && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setTimeout(wave, 1100);
      io.disconnect();
    }, { threshold: 0.4 });
    io.observe(card);
  }

  // Wave when you go to follow
  document.querySelectorAll("[data-social]").forEach((a) => {
    a.addEventListener("pointerenter", wave);
    a.addEventListener("focus", wave);
  });

  // Tap the bear
  let n = 0;
  bear.addEventListener("click", () => {
    replay("is-bounce", 420);
    toast(t(`bear.${(n++ % 3) + 1}`));
  });

  // Eyes follow the pointer (desktop only)
  if (!finePointer || prefersReducedMotion || !eyes) return;
  let raf = 0;
  window.addEventListener("pointermove", (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = bear.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return; // off-screen
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(d / 60, 1) * 5; // max 5 units in SVG space
      eyes.style.transform = `translate(${((dx / d) * m).toFixed(2)}px, ${((dy / d) * m).toFixed(2)}px)`;
    });
  }, { passive: true });
}

/* ---------- Problem terminals: lines print once when it scrolls into view ---------- */
function initTerm() {
  const terms = document.querySelectorAll("[data-term]");
  if (!terms.length) return;
  if (!("IntersectionObserver" in window)) return terms.forEach((t) => t.classList.add("is-typed"));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-typed");
      io.unobserve(entry.target);
    });
  }, { threshold: 0.4 });
  terms.forEach((t) => io.observe(t));
}

/* ---------- Floating 3D shapes: scroll parallax ---------- */
function initFloat3d() {
  const items = [...document.querySelectorAll(".float3d")];
  if (!items.length) return;
  let raf = 0;
  const update = () => {
    raf = 0;
    const vh = window.innerHeight;
    items.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const depth = parseFloat(el.dataset.depth) || 0.25;
      const offset = (r.top + r.height / 2 - vh / 2) * depth;
      el.style.setProperty("--py", `${offset.toFixed(1)}px`);
    });
  };
  update();
  window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener("resize", update, { passive: true });
}

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
  const el = document.querySelector("[data-toast]");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2800);
}

/* Website showcase carousel: three windows (centre + tilted sides).
   Roles rotate via is-left / is-center / is-right; CSS animates the move.
   Arrows, dots, clicking a side window, swipe, and a gentle autoplay that
   pauses on hover/focus, off-screen, in a hidden tab, or with reduced motion. */
function initCarousel() {
  const track = document.querySelector("[data-carousel]");
  if (!track) return;
  const slides = [...track.querySelectorAll(".shot")];
  const n = slides.length;
  const dots = [...document.querySelectorAll("[data-carousel-dot]")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = Math.max(0, slides.findIndex((s) => s.classList.contains("is-center")));
  let timer = 0, hovering = false, visible = false;

  const go = (k) => {
    index = (k + n) % n;
    slides.forEach((s, j) => {
      const d = (j - index + n) % n;
      s.classList.toggle("is-center", d === 0);
      s.classList.toggle("is-right", d === 1);
      s.classList.toggle("is-left", d === n - 1);
      s.setAttribute("aria-hidden", d === 0 ? "false" : "true");
    });
    dots.forEach((b, j) => b.setAttribute("aria-current", j === index ? "true" : "false"));
  };
  const stop = () => { clearInterval(timer); timer = 0; };
  const play = () => {
    stop();
    if (reduce || hovering || !visible || document.hidden) return;
    timer = setInterval(() => go(index + 1), 5000);
  };
  const user = (k) => { go(k); play(); };

  document.querySelector("[data-carousel-prev]")?.addEventListener("click", () => user(index - 1));
  document.querySelector("[data-carousel-next]")?.addEventListener("click", () => user(index + 1));
  dots.forEach((b) => b.addEventListener("click", () => user(+b.dataset.carouselDot)));
  slides.forEach((s, j) => s.addEventListener("click", () => { if (j !== index) user(j); }));

  // swipe
  let x0 = null;
  track.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  track.addEventListener("pointerup", (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) user(index + (dx < 0 ? 1 : -1));
  });
  track.addEventListener("pointercancel", () => { x0 = null; });

  const stage = track.parentElement;
  stage.addEventListener("pointerenter", () => { hovering = true; stop(); });
  stage.addEventListener("pointerleave", () => { hovering = false; play(); });
  stage.addEventListener("focusin", () => { hovering = true; stop(); });
  stage.addEventListener("focusout", () => { hovering = false; play(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); }, { threshold: 0.3 }).observe(track);
  document.addEventListener("visibilitychange", play);
  go(index);
}

/* ---------- Time-limited blocks (promo) ----------
   Anything with data-expires="<ISO date>" is removed once that moment passes. */
function initExpiry() {
  const now = Date.now();
  document.querySelectorAll("[data-expires]").forEach((el) => {
    const end = Date.parse(el.dataset.expires);
    if (!Number.isNaN(end) && now >= end) el.remove();
  });
}
