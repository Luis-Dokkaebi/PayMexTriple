import type { ReactNode } from "react";

export type RigorStatus = "Verificado" | "Simulado" | "En validación";

const STATUS: Record<RigorStatus, string> = {
  Verificado: "border-emerald-600 text-emerald-800 dark:text-emerald-300",
  Simulado: "border-sky-600 text-sky-800 dark:text-sky-300",
  "En validación": "border-amber-600 text-amber-800 dark:text-amber-300",
};

interface Pair {
  hypothesis: ReactNode;
  thesis: ReactNode;
}

function Row({ label, pair }: { label: string; pair: Pair }) {
  return (
    <div>
      <p className="mb-2 font-mono text-xs uppercase tracking-wide text-zinc-500">{label}</p>
      <div className="grid items-stretch gap-2 md:grid-cols-[1fr_auto_1fr]">
        <div className="rounded-xl border border-zinc-300 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-900">
          <p className="mb-1 text-xs font-semibold uppercase text-zinc-500">Hipótesis</p>
          {pair.hypothesis}
        </div>
        <span aria-hidden className="self-center text-center text-xl text-zinc-400">→</span>
        <div className="rounded-xl border-2 border-zinc-900 bg-white p-3 text-sm dark:border-zinc-200 dark:bg-zinc-900">
          <p className="mb-1 text-xs font-semibold uppercase text-zinc-500">Tesis</p>
          {pair.thesis}
        </div>
      </div>
    </div>
  );
}

/** Capa 3: «Rigor científico». Hipótesis → Tesis del problema y de la solución, antes de las ecuaciones. */
export function HypothesisThesis({ problem, solution, status, theorems }: { problem: Pair; solution: Pair; status: RigorStatus; theorems: string }) {
  return (
    <section aria-label="Rigor científico: hipótesis y tesis" className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">Rigor científico: hipótesis y tesis</p>
        <span className={`rounded-full border px-2 py-0.5 font-mono text-[11px] uppercase ${STATUS[status]}`}>Estado: {status}</span>
      </div>
      <Row label="El problema" pair={problem} />
      <Row label="La solución" pair={solution} />
      <p className="text-xs text-zinc-500">Respaldo formal: {theorems}.</p>
    </section>
  );
}
