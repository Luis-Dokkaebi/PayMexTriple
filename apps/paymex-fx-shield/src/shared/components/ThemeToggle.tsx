"use client";

import { useEffect, useState } from "react";
import { THEME_STORAGE_KEY } from "../lib/theme";

const STORAGE_KEY = THEME_STORAGE_KEY;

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
