import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  tone?: "default" | "muted" | "deep";
}

const TONES = {
  default: "",
  muted: "bg-zinc-100/70 dark:bg-zinc-900/60",
  deep: "bg-pm-deep text-pm-paper",
};

export function Section({ id, eyebrow, title, intro, children, tone = "default" }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-20 px-4 py-16 sm:py-20 ${TONES[tone]}`}>
      <div className="mx-auto max-w-6xl">
        {eyebrow && (
          <p className={`font-mono text-xs uppercase tracking-[0.2em] ${tone === "deep" ? "text-pm-gold" : "text-pm-deep dark:text-pm-accent"}`}>
            {eyebrow}
          </p>
        )}
        <h2 id={`${id}-title`} className="mt-2 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h2>
        {intro && <div className={`mt-4 max-w-3xl text-lg ${tone === "deep" ? "text-pm-paper/85" : "text-zinc-600 dark:text-zinc-300"}`}>{intro}</div>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 ${className}`}>
      {children}
    </div>
  );
}

/** Nota al pie de precisión técnica (Link A). */
export function PrecisionNote({ children }: { children: ReactNode }) {
  return (
    <aside className="mt-6 rounded-xl border-l-4 border-pm-gold bg-amber-50/60 p-4 text-sm text-zinc-700 dark:bg-amber-950/20 dark:text-zinc-300">
      <strong className="font-semibold">Nota de precisión: </strong>
      {children}
    </aside>
  );
}
