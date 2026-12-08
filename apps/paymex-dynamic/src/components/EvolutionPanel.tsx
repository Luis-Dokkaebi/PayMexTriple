"use client";

import { useState } from "react";
import { activeVersion, evaluate, promote, propose, rollback, seedHistory, type FlowHistory, type FlowVersion } from "@/lib/evolution/versions";
import { Tag } from "@/shared/components/Tag";

const STATUS_LABEL: Record<FlowVersion["status"], string> = {
  active: "En producción",
  superseded: "Reemplazada",
  rolled_back: "Revertida",
  rejected: "Rechazada",
  candidate: "Candidata",
};

function fmtDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "—";
}

export function EvolutionPanel({ flow, globalKill }: { flow: string; globalKill: boolean }) {
  const [history, setHistory] = useState<FlowHistory>(() => seedHistory(flow));
  const [candidate, setCandidate] = useState<FlowVersion | null>(null);
  const [flowKill, setFlowKill] = useState(false);
  const stopped = globalKill || flowKill;
  const active = activeVersion(history);
  const verdict = candidate ? evaluate(candidate, active) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">
          Flujo «{history.flow}» · activo <span className="font-mono">{active.id}</span>
        </p>
        <div className="flex items-center gap-2">
          <Tag kind="Demostrativo" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={flowKill} onChange={(e) => setFlowKill(e.target.checked)} className="h-4 w-4 accent-red-600" />
            Kill switch del flujo
          </label>
        </div>
      </div>

      <ol className="grid gap-3 md:grid-cols-3 xl:grid-cols-4" aria-label="Línea de versiones">
        {history.versions.map((v) => (
          <li
            key={v.id}
            className={`rounded-xl border p-4 text-sm ${
              v.status === "active" ? "border-2 border-pm-accent" : v.status === "rejected" ? "border-red-400 opacity-80" : "border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold">{v.id}</span>
              <span className="text-xs text-zinc-500">{STATUS_LABEL[v.status]}</span>
            </div>
            <ul className="mt-2 space-y-1">
              {v.changes.map((c) => <li key={c.description}>+ {c.description}</li>)}
            </ul>
            <p className="mt-2 font-mono text-xs">
              precisión costo puesto ±{v.costErrorPct} % · eval {v.evalScore}
            </p>
            <p className="mt-1 text-xs text-zinc-500">Aprobó: {v.approvedBy ?? "—"} · {fmtDate(v.promotedAt)}</p>
            {v.note && <p className="mt-1 text-xs text-zinc-500">{v.note}</p>}
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={stopped || !!candidate}
          onClick={() => setCandidate(propose(history))}
          className="rounded-lg bg-pm-deep px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 dark:bg-pm-accent dark:text-pm-ink"
        >
          Proponer variante
        </button>
        <button
          type="button"
          disabled={stopped || !active.parent}
          onClick={() => setHistory(rollback(history))}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold disabled:opacity-40 dark:border-zinc-700"
        >
          Revertir a {active.parent ?? "—"}
        </button>
      </div>
      {stopped && <p role="status" className="text-sm text-red-600">Flujo detenido por interruptor de emergencia. Nada evoluciona ni se ejecuta.</p>}

      {candidate && verdict && (
        <div role="dialog" aria-label="Evaluación en sandbox" className="rounded-xl border border-dashed border-kiilo p-4">
          <p className="font-semibold">Candidata {candidate.id} · evaluada en sandbox contra el set de evaluación</p>
          <p className="mt-1 text-sm">Cambio: {candidate.changes.map((c) => c.description).join(", ")}</p>
          <p className={`mt-2 text-sm font-medium ${verdict.passes ? "text-emerald-700 dark:text-pm-accent" : "text-red-600"}`}>{verdict.reason}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setHistory(promote(history, candidate, "Líder de operaciones (demo)", new Date()));
                setCandidate(null);
              }}
              className="rounded-lg bg-kiilo px-4 py-2 text-sm font-semibold text-white"
            >
              {verdict.passes ? "Aprobar y promover (humano)" : "Registrar rechazo"}
            </button>
            <button type="button" onClick={() => setCandidate(null)} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">
              Descartar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
