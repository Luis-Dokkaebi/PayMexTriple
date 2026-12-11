import type { ReactNode } from "react";
import { ModalButton } from "./ModalButton";

function BulbIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />
    </svg>
  );
}

/** Capa 2: tarjeta lateral con la analogía cotidiana. Cero fórmulas, cero jerga. */
export function FeynmanButton({ title = "Explícamelo como Feynman · Pay Mex", children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <ModalButton
      side
      title={title}
      label={
        <span className="inline-flex items-center gap-1.5">
          <BulbIcon />
          {title}
        </span>
      }
      className={
        className ??
        "rounded-full border border-amber-500/70 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/10 focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300"
      }
    >
      <div className="space-y-4 text-base leading-relaxed">{children}</div>
    </ModalButton>
  );
}

interface ExecHeaderProps {
  problem: string;
  solution: string;
  feynman?: ReactNode;
  /** "dark" para fondos oscuros (hero). */
  tone?: "light" | "dark";
}

/** Capa 1: cabecera ejecutiva de 5 segundos. Problema con dinero en juego y mecanismo de solución. */
export function ExecHeader({ problem, solution, feynman, tone = "light" }: ExecHeaderProps) {
  const text = tone === "dark" ? "text-pm-paper/90" : "text-zinc-700 dark:text-zinc-200";
  return (
    <div className="mb-6 flex flex-col gap-2">
      <p className={`flex items-start gap-2 text-sm ${text}`}>
        <span className="mt-0.5 shrink-0 rounded-full bg-red-600 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-white">Problema</span>
        <span>{problem}</span>
      </p>
      <p className={`flex items-start gap-2 text-sm ${text}`}>
        <span className="mt-0.5 shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-white">Solución Pay Mex</span>
        <span>{solution}</span>
      </p>
      {feynman && (
        <div>
          <FeynmanButton className={tone === "dark" ? "rounded-full border border-amber-400/70 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-400/10" : undefined}>
            {feynman}
          </FeynmanButton>
        </div>
      )}
    </div>
  );
}
