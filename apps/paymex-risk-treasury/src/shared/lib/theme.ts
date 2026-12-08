/** Utilidades de tema usables en servidor (layout) y cliente. */
export const THEME_STORAGE_KEY = "pm-theme";

/** Script inline que aplica el tema antes del primer pintado (evita parpadeo). */
export function themeInitScriptFor(fallback: "system" | "dark" | "light"): string {
  const auto = fallback === "system" ? `window.matchMedia("(prefers-color-scheme: dark)").matches` : String(fallback === "dark");
  return `(() => {try {var t = localStorage.getItem("${THEME_STORAGE_KEY}");var d = t ? t === "dark" : ${auto};document.documentElement.classList.toggle("dark", d);} catch (e) {}})();`;
}
