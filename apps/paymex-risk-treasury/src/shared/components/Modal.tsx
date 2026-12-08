"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
  /** Tarjeta lateral (drawer) en lugar de diálogo centrado. */
  side?: boolean;
}

/** Diálogo modal accesible: Escape cierra, foco al abrir y al cerrar regresa al disparador. */
export function Modal({ open, onClose, title, children, wide = false, side = false }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className={`fixed inset-0 z-50 flex overflow-y-auto bg-black/60 backdrop-blur-sm ${side ? "justify-end" : "items-start justify-center p-3 sm:p-8"}`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`anim-fade-up relative w-full bg-pm-paper p-5 text-pm-ink shadow-2xl outline-none sm:p-8 dark:bg-zinc-950 dark:text-pm-paper ${
          side ? "min-h-full max-w-md" : `${wide ? "max-w-6xl" : "max-w-3xl"} rounded-3xl`
        }`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-xl font-semibold sm:text-2xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
