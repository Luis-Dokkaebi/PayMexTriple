import type { FxAnalysis } from "../../lib/fxcenter/engine";
import { fmtMXN } from "../../lib/format";

const ROWS = [
  { key: "favorable", label: "Favorable", tone: "border-emerald-400/40 text-emerald-200" },
  { key: "central", label: "Central", tone: "border-sky-400/40 text-sky-200" },
  { key: "adverse", label: "Adverso", tone: "border-amber-400/50 text-amber-200" },
] as const;

/** Tres escenarios con tipo, valor en MXN e impacto contra hoy y contra presupuesto. Positivo = mejor para el cliente. */
export function ScenarioCards({ analysis, compact = false }: { analysis: FxAnalysis; compact?: boolean }) {
  const { currency } = analysis.input;
  return (
    <div className={`grid gap-2 ${compact ? "" : "sm:grid-cols-3"}`}>
      {ROWS.map((r) => {
        const p = analysis.scenarios[r.key];
        return (
          <article key={r.key} className={`rounded-xl border bg-white/[0.03] p-3 ${r.tone}`}>
            <p className="text-[11px] uppercase tracking-wide">{r.label}{analysis.scenarioKind === "modelo" ? ` · p${r.key === "favorable" ? "5" : r.key === "central" ? "50" : "95"}` : ""}</p>
            <p className="mt-1 font-mono text-lg font-semibold text-zinc-100">{p.rate.toFixed(4)} <span className="text-xs font-normal text-zinc-400">MXN/{currency}</span></p>
            <dl className="mt-1 space-y-0.5 text-xs text-zinc-300">
              <div className="flex justify-between gap-2"><dt>Valor</dt><dd className="font-mono">{fmtMXN(p.valueMxn)}</dd></div>
              <div className="flex justify-between gap-2"><dt>vs. hoy</dt><dd className="font-mono">{p.vsReferenceMxn >= 0 ? "+" : ""}{fmtMXN(p.vsReferenceMxn)}</dd></div>
              <div className="flex justify-between gap-2"><dt>vs. presupuesto</dt><dd className="font-mono">{p.vsBudgetMxn >= 0 ? "+" : ""}{fmtMXN(p.vsBudgetMxn)}</dd></div>
            </dl>
          </article>
        );
      })}
      <p className={`text-[11px] text-zinc-400 ${compact ? "" : "sm:col-span-3"}`}>
        {analysis.scenarioKind === "modelo" ? `Percentiles de ${analysis.paths.toLocaleString("es-MX")} trayectorias simuladas (semilla ${analysis.seed}).` : "Estrés manual definido por el usuario."} No son predicciones ni cotizaciones.
      </p>
    </div>
  );
}
