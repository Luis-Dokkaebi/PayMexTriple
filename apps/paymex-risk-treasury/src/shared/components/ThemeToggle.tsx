"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "pm-theme";

/** Script inline para aplicar el tema antes del primer pintado (evita parpadeo). */
export const themeInitScript = `(() => {try {var t = localStorage.getItem("${STORAGE_KEY}");var d = t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark", d);} catch (e) {}})();`;

export function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // Almacenamiento no disponible (modo privado): el tema solo dura la sesión.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark ?? false}
      aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      className="rounded-full border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
    >
      <span aria-hidden>{dark ? "☀︎" : "☾"}</span>
    </button>
  );
}
