import type { EvolutionCycle } from "../lib/evolution";

const fmt = (v: number, unit?: string) => (unit === "%" ? `${(v * 100).toFixed(1)} %` : unit ? `${v.toLocaleString("es-MX", { maximumFractionDigits: 2 })} ${unit}` : v.toLocaleString("es-MX", { maximumFractionDigits: 3 }));

/** «Traza de Autoevolución Kiilonova»: prueba observable del ciclo recursivo. */
export function EvolutionTrace({ cycle, idle }: { cycle: EvolutionCycle | null; idle: string }) {
  return (
    <details key={cycle ? `${cycle.from}-${cycle.to}-${cycle.deviation}` : "idle"} open={Boolean(cycle)} className="rounded-2xl border border-violet-500/50 bg-zinc-950 p-4 text-sm text-zinc-100">
      <summary className="cursor-pointer font-semibold text-violet-300">
        Traza de Autoevolución Kiilonova {cycle ? `· ${cycle.from} → ${cycle.to}` : "· en espera"}
      </summary>
      {!cycle ? (
        <p className="mt-3 text-zinc-400">{idle}</p>
      ) : (
        <ol className="mt-3 space-y-3 font-mono text-xs" aria-live="polite">
          <li>
            <span className="text-violet-300">1 · Desviación detectada</span>
            <p className="mt-0.5 font-sans text-sm">{cycle.deviation}</p>
          </li>
          <li>
            <span className="text-violet-300">2 · Mutación del grafo</span>
            <p className="mt-0.5 font-sans text-sm">{cycle.mutation}</p>
          </li>
          <li>
            <span className="text-violet-300">3 · Verificación formal de invariantes</span>
            <ul className="mt-1 space-y-0.5">
              {cycle.invariants.map((inv) => (
                <li key={inv.id} className="flex flex-wrap justify-between gap-2">
                  <span>{inv.label}: {fmt(inv.value, inv.unit)} {inv.op} {fmt(inv.limit, inv.unit)}</span>
                  <span className={inv.pass ? "text-emerald-400" : "text-red-400"}>{inv.pass ? "PASS" : "FAIL"}</span>
                </li>
              ))}
            </ul>
          </li>
          <li>
            <span className="text-violet-300">4 · Política activa</span>
            <p className="mt-0.5 font-sans text-sm">
              {cycle.allPass ? `Nueva política ${cycle.to} promovida (reversible a ${cycle.from}).` : `Mutación rechazada: sigue ${cycle.from}. Se notifica a una persona.`}
            </p>
          </li>
        </ol>
      )}
    </details>
  );
}
