/* =========================================================
   theme.js — light / dark mode
   - Default: follows the system setting (prefers-color-scheme),
     and keeps following it live if the system changes.
   - The toggle saves a manual choice. Picking the same theme as
     the system clears the saved choice, so it follows the system again.
   - Loaded in <head> (no defer) so the right theme is set before
     the first paint — no white flash in dark mode.
   ========================================================= */
(function () {
  const KEY = "theme";
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const META_COLOR = { light: "#fff8f5", dark: "#140709" };

  const system = () => (media.matches ? "dark" : "light");
  const saved = () => {
    try {
      const v = localStorage.getItem(KEY);
      return v === "light" || v === "dark" ? v : null;
    } catch {
      return null;
    }
  };

  function label(theme) {
    const key = theme === "dark" ? "theme.toLight" : "theme.toDark";
    if (window.I18N) return window.I18N.t(key);
    return theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  }

  function apply(theme, { animate = false } = {}) {
    // Switch colours in one frame: no element lags behind on its own transition
    if (animate) root.classList.add("theme-switching");
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", META_COLOR[theme]);
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", label(theme));
      btn.setAttribute("aria-pressed", String(theme === "dark"));
    });
    if (animate) {
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
    }
    document.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }));
  }

  // 1) Before first paint
  apply(saved() || system());

  // 2) Follow live system changes unless the user picked one
  media.addEventListener("change", () => {
    if (!saved()) apply(system(), { animate: true });
  });

  // 3) Toggle button
  document.addEventListener("DOMContentLoaded", () => {
    apply(root.dataset.theme); // sets labels now that buttons exist
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = root.dataset.theme === "dark" ? "light" : "dark";
        try {
          if (next === system()) localStorage.removeItem(KEY);
          else localStorage.setItem(KEY, next);
        } catch {}
        apply(next, { animate: true });
      });
    });
  });

  // Keep the button label in the current language
  document.addEventListener("langchange", () => apply(root.dataset.theme));

  window.Theme = { get current() { return root.dataset.theme; } };
})();
