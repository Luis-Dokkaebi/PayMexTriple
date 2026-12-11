import { DEMO_INCENTIVE, INCENTIVE_CAP_MXN, RECOMMENDED_INCENTIVE, compareIncentives } from "@/shared/lib/fxcenter/incentive";
import { DEMO_CASE, DEMO_MARKET } from "@/shared/lib/fxcenter/case";
import { crossRate, crossVol } from "@/shared/lib/fxcenter/engine";
import { fmtMXN, fmtPct } from "@/shared/lib/format";

const OPTIONS = compareIncentives(DEMO_INCENTIVE, {
  spot: crossRate(DEMO_MARKET.usdMxn, DEMO_MARKET.usdCny),
  threshold: DEMO_CASE.budgetRate,
  vol: crossVol(DEMO_MARKET.volUsdMxn, DEMO_MARKET.volUsdCny, DEMO_MARKET.rho),
  days: DEMO_CASE.dueDays,
});

/** Tres hipótesis para el incentivo de hasta $1,000 MXN. Ninguna es una cobertura, un seguro ni una garantía. */
export function IncentiveLab() {
  return (
    <section aria-labelledby="incentivo-title" className="space-y-4">
      <header>
        <p className="font-mono text-xs uppercase tracking-wide text-sky-300">Incentivo de hasta {fmtMXN(INCENTIVE_CAP_MXN)}</p>
        <h3 id="incentivo-title" className="text-2xl font-semibold">¿Cómo dar hasta $1,000 MXN sin crear un riesgo que no controlamos?</h3>
        <p className="mt-1 max-w-3xl text-sm text-zinc-300">Supuestos demo: {DEMO_INCENTIVE.eligibleOpsPerMonth} operaciones elegibles al mes, comisión de {fmtMXN(DEMO_INCENTIVE.feePerOpMxn)} por operación, {fmtPct(DEMO_INCENTIVE.verifiedShare, 0)} verificadas y CAC base de {fmtMXN(DEMO_INCENTIVE.baselineCacMxn)}.</p>
      </header>
      <div className="grid gap-3 lg:grid-cols-3">
        {OPTIONS.map((o) => {
          const rec = o.id === RECOMMENDED_INCENTIVE;
          return (
            <article key={o.id} className={`flex flex-col rounded-2xl border p-4 text-sm ${rec ? "border-emerald-400/70 bg-emerald-400/[0.06]" : "border-white/10 bg-white/[0.03]"}`}>
              <p className="font-mono text-xs text-zinc-400">Hipótesis {o.id}{rec ? " · sugerida para piloto, sujeta a revisión legal" : ""}</p>
              <h4 className="mt-1 font-semibold">{o.name}</h4>
              <p className="mt-1 text-xs text-zinc-300">{o.objective}</p>
              <dl className="mt-3 space-y-1 text-xs">
                <div><dt className="inline text-zinc-400">Disparador: </dt><dd className="inline">{o.trigger}</dd></div>
                <div><dt className="inline text-zinc-400">Fórmula: </dt><dd className="inline font-mono">{o.formula}</dd></div>
                <div className="flex justify-between"><dt className="text-zinc-400">Costo esperado por operación</dt><dd className="font-mono">{fmtMXN(o.expectedPerOpMxn)}</dd></div>
                <div className="flex justify-between"><dt className="text-zinc-400">Presupuesto mensual</dt><dd className="font-mono">{fmtMXN(o.monthlyBudgetMxn)}</dd></div>
                <div className="flex justify-between"><dt className="text-zinc-400">CAC resultante</dt><dd className="font-mono">{fmtMXN(o.cacMxn)}</dd></div>
                <div className="flex justify-between"><dt className="text-zinc-400">Impacto en ingreso por comisión</dt><dd className="font-mono">{fmtPct(o.marginImpactPct)}</dd></div>
                <div className="flex justify-between"><dt className="text-zinc-400">Riesgo de abuso</dt><dd className={o.abuseRisk === "alto" ? "text-amber-300" : "text-zinc-200"}>{o.abuseRisk}</dd></div>
              </dl>
              <p className="mt-2 text-[11px] text-zinc-400">{o.abuseNotes}</p>
              <p className="mt-2 text-[11px] text-zinc-400"><strong className="text-zinc-300">Contable:</strong> {o.accounting}</p>
              <p className="mt-1 text-[11px] text-zinc-400"><strong className="text-zinc-300">Legal:</strong> {o.legal}</p>
              <p className="mt-auto pt-3 font-mono text-[11px] text-zinc-300">{o.example}</p>
            </article>
          );
        })}
      </div>
      <p className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300">
        Sugerencia: piloto limitado con la hipótesis {RECOMMENDED_INCENTIVE} porque no crea una obligación ligada al tipo de cambio y su costo es acotado. Es una propuesta, no una decisión: requiere revisión de abogados en México, del contador y aprobación del comité antes de comunicarse a clientes.
      </p>
    </section>
  );
}
