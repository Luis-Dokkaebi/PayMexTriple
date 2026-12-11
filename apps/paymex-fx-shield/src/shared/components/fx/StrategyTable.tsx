import type { StrategyResult } from "../../lib/fxcenter/engine";
import { fmtMXN, fmtPct } from "../../lib/format";
import { Term } from "./Term";

interface StrategyTableProps {
  strategies: readonly StrategyResult[];
  /** "import": cifras son costo en MXN; "export": ingreso en MXN. */
  side: "import" | "export";
  compact?: boolean;
}

/** Comparador sin recomendación automática: muestra resultados por escenario, riesgo residual y requisitos. */
export function StrategyTable({ strategies, side, compact = false }: StrategyTableProps) {
  const unit = side === "import" ? "Costo total en MXN" : "Ingreso total en MXN";
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full min-w-[720px] text-left text-xs text-zinc-200">
        <caption className="px-3 py-2 text-left text-[11px] text-zinc-400">
          {unit} por escenario del modelo. Ninguna fila es una recomendación ni una cotización. Pay Mex no elige por el cliente.
        </caption>
        <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-zinc-400">
          <tr>
            <th scope="col" className="px-3 py-2">Alternativa</th>
            <th scope="col" className="px-3 py-2 text-right">Favorable</th>
            <th scope="col" className="px-3 py-2 text-right">Central</th>
            <th scope="col" className="px-3 py-2 text-right">Adverso</th>
            <th scope="col" className="px-3 py-2 text-right"><Term k="es">ES 95 %</Term></th>
            <th scope="col" className="px-3 py-2 text-right">Riesgo residual</th>
            <th scope="col" className="px-3 py-2 text-right">Costo inicial</th>
            {!compact && <th scope="col" className="px-3 py-2">Contraparte · liquidez · requisitos</th>}
          </tr>
        </thead>
        <tbody>
          {strategies.map((s) => (
            <tr key={s.id} className="border-t border-white/5 align-top">
              <th scope="row" className="px-3 py-2 font-medium">
                {s.name}
                <span className="block text-[11px] font-normal text-zinc-400">{s.instrument}</span>
                {!s.available && <span className="mt-1 inline-block rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] text-amber-300">{s.availabilityNote}</span>}
              </th>
              {s.outcomes ? (
                <>
                  <td className="px-3 py-2 text-right font-mono">{fmtMXN(s.outcomes.favorable)}</td>
                  <td className="px-3 py-2 text-right font-mono">{fmtMXN(s.outcomes.central)}</td>
                  <td className="px-3 py-2 text-right font-mono">{fmtMXN(s.outcomes.adverse)}</td>
                  <td className="px-3 py-2 text-right font-mono">{s.tail ? fmtMXN(s.tail.es95) : "—"}</td>
                  <td className="px-3 py-2 text-right font-mono">{s.residualRatio === null ? "—" : fmtPct(s.residualRatio, 0)}</td>
                </>
              ) : (
                <td colSpan={5} className="px-3 py-2 text-center text-zinc-400">Sin cálculo: {s.availabilityNote}</td>
              )}
              <td className="px-3 py-2 text-right font-mono">{s.upfrontMxn ? fmtMXN(s.upfrontMxn) : "—"}</td>
              {!compact && (
                <td className="px-3 py-2 text-[11px] text-zinc-400">
                  {s.counterpartyRisk} · {s.liquidity} · {s.collateral}
                  <span className="block">{s.requirements.join(" · ")}</span>
                  <span className="block text-zinc-500">{s.provider}</span>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
