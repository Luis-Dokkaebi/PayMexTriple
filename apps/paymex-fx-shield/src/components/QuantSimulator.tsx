"use client";

import { useMemo, useState } from "react";
import { actuarialLab, ASSETS, DEFAULT_SYNTHETIC, evolvedWeights, evolveOnCorrelationBreak, LEG_LABELS, POLICY_V1, synthCurve, syntheticHedge, type AssetId, type LegId, type SyntheticInput } from "@/lib/quant";
import { EvolutionTrace } from "@/shared/components/EvolutionTrace";
import { fmtMXN, fmtRate, fmtUSD } from "@/shared/lib/format";
import { Segmented } from "@/shared/components/Field";
import { LineChart } from "@/shared/components/LineChart";
import { Tag } from "@/shared/components/Tag";

const EMERALD = "#10B981";
const AMBER = "#F59E0B";
const CRIMSON = "#EF4444";
const CURVE_LO = 15.5;
const CURVE_HI = 22.5;

interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}

function Slider({ id, label, value, min, max, step, display, onChange }: SliderProps) {
  return (
    <label htmlFor={id} className="block">
      <span className="flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-mono">{display}</span>
      </span>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-emerald-500" />
    </label>
  );
}

/** «La Tarjeta del Uno Financiera»: cobertura sintética del exportador con patas configurables. */
export function QuantSimulator() {
  const [input, setInput] = useState<SyntheticInput>({ ...DEFAULT_SYNTHETIC, legs: { ...DEFAULT_SYNTHETIC.legs } });
  const set = <K extends keyof SyntheticInput>(k: K, v: SyntheticInput[K]) => setInput((p) => ({ ...p, [k]: v }));
  const toggleLeg = (leg: LegId) => setInput((p) => ({ ...p, legs: { ...p.legs, [leg]: !p.legs[leg] } }));

  const [version, setVersion] = useState("v1.0");
  const [tampered, setTampered] = useState(false);
  const r = useMemo(() => syntheticHedge(input), [input]);
  const lab = useMemo(() => actuarialLab(input), [input]);
  const cycle = useMemo(() => evolveOnCorrelationBreak(input, version, !tampered), [input, version, tampered]);
  const evolved = input.policyWeights !== undefined;

  function adopt() {
    if (!cycle?.allPass) return;
    setInput((p) => ({ ...p, policyWeights: evolvedWeights(p.policyWeights ?? POLICY_V1) }));
    setVersion(cycle.to);
  }

  function rollback() {
    setInput((p) => ({ ...p, policyWeights: undefined }));
    setVersion("v1.0");
  }
  const curve = useMemo(() => synthCurve(input, CURVE_LO, CURVE_HI), [input]);
  const mirrored = +(2 * input.s0 - 17).toFixed(2);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,340px)_1fr]">
      <form className="space-y-5" onSubmit={(e) => e.preventDefault()} aria-label="Controles del motor cuantitativo">
        <Slider id="q-amt" label="Monto de la operación" value={input.amountUsd} min={50_000} max={5_000_000} step={50_000} display={fmtUSD(input.amountUsd)} onChange={(v) => set("amountUsd", v)} />
        <Segmented label="Plazo" value={input.days} options={[30, 60, 90].map((d) => ({ value: d, label: `${d} días` }))} onChange={(v) => set("days", v)} />
        <Slider id="q-s0" label="Tipo de cambio inicial" value={input.s0} min={16} max={22} step={0.05} display={fmtRate(input.s0)} onChange={(v) => set("s0", v)} />
        <div>
          <Slider id="q-st" label="Escenario al vencimiento" value={input.sT} min={CURVE_LO} max={CURVE_HI} step={0.05} display={fmtRate(input.sT)} onChange={(v) => set("sT", v)} />
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            {[17, 16].map((v) => (
              <button key={v} type="button" onClick={() => set("sT", v)} className="rounded-full border border-zinc-300 px-2 py-1 dark:border-zinc-700">Cae a {v.toFixed(2)}</button>
            ))}
            <button type="button" onClick={() => set("sT", mirrored)} className="rounded-full border border-amber-500 px-2 py-1 text-amber-700 dark:text-amber-300">¿Y si el pronóstico falla? ({mirrored.toFixed(2)})</button>
          </div>
        </div>
        <label className="block text-sm">
          <span className="font-medium">Activo subyacente</span>
          <select value={input.asset} onChange={(e) => set("asset", e.target.value as AssetId)} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950">
            {ASSETS.map((a) => <option key={a.id} value={a.id}>{a.label} (β {a.beta})</option>)}
          </select>
        </label>
        <fieldset>
          <legend className="text-sm font-medium">Estrategia sintética</legend>
          <div className="mt-2 space-y-1.5 text-sm">
            {(Object.keys(LEG_LABELS) as LegId[]).map((leg) => (
              <label key={leg} className="flex items-center gap-2">
                <input type="checkbox" checked={input.legs[leg]} onChange={() => toggleLeg(leg)} className="h-4 w-4 accent-emerald-500" />
                {LEG_LABELS[leg]}
              </label>
            ))}
          </div>
        </fieldset>
        <Slider id="q-ratio" label="Proporción cubierta" value={input.hedgeRatio} min={0} max={1.5} step={0.05} display={`${Math.round(input.hedgeRatio * 100)} %`} onChange={(v) => set("hedgeRatio", v)} />
        <Slider id="q-corr" label="Correlación que se cumple" value={input.correlationRealized} min={0} max={1} step={0.05} display={`${Math.round(input.correlationRealized * 100)} %`} onChange={(v) => set("correlationRealized", v)} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={tampered} onChange={(e) => setTampered(e.target.checked)} className="h-4 w-4 accent-red-500" />
          Simular respaldo alterado (A5 detecta huella SHA-256 distinta)
        </label>
        <div className="flex flex-wrap gap-1">
          <Tag kind="Escenario simulado" />
          <Tag kind="Modelo Kiilonova" />
        </div>
      </form>

      <div className="min-w-0 space-y-5" aria-live="polite">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Pactado" value={fmtMXN(r.agreedMxn)} sub={`${fmtUSD(input.amountUsd)} × ${fmtRate(input.s0)}`} />
          <Stat label="Sin cobertura" value={fmtMXN(r.unhedgedLossMxn)} sub={`recibes ${fmtMXN(r.unhedgedMxn)}`} color={r.unhedgedLossMxn < 0 ? CRIMSON : EMERALD} />
          <Stat
            label={r.surplusMxn >= 0 ? "Con motor: capital conservado + excedente" : "Con motor: déficit"}
            value={`${r.surplusMxn >= 0 ? "+" : ""}${fmtMXN(r.surplusMxn)}`}
            sub={`recibes ${fmtMXN(r.hedgedMxn)}`}
            color={r.conserved ? EMERALD : r.surplusMxn > r.unhedgedLossMxn ? AMBER : CRIMSON}
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full min-w-[520px] text-sm">
            <caption className="sr-only">Resultado por pata de la estrategia</caption>
            <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th scope="col" className="px-3 py-2">Pata (A4 · Estructurador)</th>
                <th scope="col" className="px-3 py-2">Peso</th>
                <th scope="col" className="px-3 py-2">Detalle</th>
                <th scope="col" className="px-3 py-2">Resultado</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {r.legs.map((l) => (
                <tr key={l.id} className="border-t border-zinc-200 dark:border-zinc-800">
                  <th scope="row" className="px-3 py-2 text-left font-sans font-medium">{l.label}</th>
                  <td className="px-3 py-2">{Math.round(l.weight * 100)} %</td>
                  <td className="px-3 py-2 text-xs">{l.detail}</td>
                  <td className="px-3 py-2" style={{ color: l.payoffMxn >= 0 ? EMERALD : CRIMSON }}>{fmtMXN(l.payoffMxn)}</td>
                </tr>
              ))}
              <tr className="border-t border-zinc-200 dark:border-zinc-800">
                <th scope="row" className="px-3 py-2 text-left font-sans font-medium">Costos de transacción</th>
                <td /><td />
                <td className="px-3 py-2">{fmtMXN(-r.costsMxn)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <ActuarialPanel lab={lab} etfActive={input.legs.inverseEtf} />

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-violet-600 px-2 py-0.5 font-mono text-xs text-white">Política activa {version}</span>
            {evolved && (
              <button type="button" onClick={rollback} className="rounded-full border border-zinc-400 px-3 py-1 text-xs">Revertir a v1.0</button>
            )}
          </div>
          <EvolutionTrace cycle={cycle} idle={evolved ? `Política ${version} activa: commodity 0 %, permuta reforzada. Sin nuevas desviaciones.` : `Sin desviaciones. Baja la correlación por debajo de 60 % para ver el ciclo recursivo.`} />
          {cycle?.allPass && (
            <button type="button" onClick={adopt} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500">
              Aprobar y activar {cycle.to} (persona)
            </button>
          )}
        </div>

        <LineChart
          title="Valor al vencimiento: sin cobertura vs. con motor cuantitativo"
          description="MXN recibidos según el tipo de cambio al vencimiento, con y sin la estrategia sintética."
          series={[
            { label: "Sin cobertura", color: CRIMSON, points: curve.map((c) => ({ x: c.sT, y: c.unhedged })) },
            { label: "Con motor cuantitativo", color: EMERALD, points: curve.map((c) => ({ x: c.sT, y: c.hedged })) },
            { label: "Valor pactado", color: AMBER, dashed: true, points: curve.map((c) => ({ x: c.sT, y: r.agreedMxn })) },
          ]}
          xFormat={(x) => x.toFixed(2)}
          yFormat={(y) => `$${(y / 1_000_000).toFixed(1)}M`}
          xLabel="Tipo de cambio al vencimiento (MXN/USD)"
          markerX={{ x: input.sT, label: "escenario" }}
        />
        <p className="text-xs text-zinc-500">
          La permuta fija el valor en cualquier escenario y su excedente proviene de los puntos forward (diferencial de tasas). El ETF inverso pierde
          por rebalanceo diario. La pata de commodity solo protege si la correlación se cumple: muévela a 0 % para verlo.
        </p>
      </div>
    </div>
  );
}

function ActuarialPanel({ lab, etfActive }: { lab: ReturnType<typeof actuarialLab>; etfActive: boolean }) {
  const pct = (x: number) => `${(x * 100).toFixed(1)} %`;
  return (
    <section aria-labelledby="actuarial-title" className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="actuarial-title" className="font-semibold">Riesgo base y solvencia · laboratorio actuarial</h3>
        <Tag kind="Modelo Kiilonova" />
      </div>
      {etfActive && (
        <p role="note" className="mt-3 rounded-lg border border-amber-500/60 bg-amber-500/10 p-2 text-sm">
          Costo de arrastre al activar el ETF inverso: <strong className="font-mono">−{fmtMXN(lab.etfDragMxn)}</strong> (−½·L(L−1)·σ²·t con L = −1). El rebalanceo
          diario erosiona la pata aunque el pronóstico acierte.
        </p>
      )}
      <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
        <Metric label="Riesgo base ε (residuo / exposición)" value={pct(lab.basis.ratio)} hint={`Efectividad de cobertura ${pct(Math.max(0, lab.basis.effectiveness))}`} />
        <Metric label="Probabilidad de quedar bajo lo pactado" value={pct(lab.shortfallProb)} hint="2,000 escenarios Monte Carlo" />
        <Metric label="Déficit esperado E[L]" value={fmtMXN(lab.expectedShortfallMxn)} hint={`Prima equivalente P = (1+θ)E[L] = ${fmtMXN(lab.premiumMxn)}`} />
        <Metric
          label={`Reserva de solvencia (ψ(u) ≤ ${pct(lab.ruinTarget)})`}
          value={lab.reserveMxn > 0 ? fmtMXN(lab.reserveMxn) : "No requerida"}
          hint={Number.isFinite(lab.adjustmentR) ? `Cramér-Lundberg: u = −ln ε / R, R = ${lab.adjustmentR.toExponential(2)}` : "Sin déficit simulado"}
        />
        <Metric label="Recargo de seguridad θ" value={pct(lab.theta)} hint="Principio de equivalencia actuarial" />
        <Metric label="Desviación residual" value={fmtMXN(lab.basis.residualStd)} hint={`vs. ${fmtMXN(lab.basis.exposureStd)} sin cobertura`} />
      </dl>
      <p className="mt-3 text-xs text-zinc-500">
        Laboratorio cuantitativo de cobertura sintética, no una póliza: la reserva supone déficits exponenciales con media empírica y es una cota de
        Lundberg, no una garantía regulatoria (CNSF/CNBV).
      </p>
    </section>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-1 font-mono text-base font-semibold">{value}</dd>
      <dd className="text-[11px] text-zinc-500">{hint}</dd>
    </div>
  );
}

function Stat({ label, value, sub, color }: { label: string; value: string; sub: string; color?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-lg font-semibold" style={color ? { color } : undefined}>{value}</p>
      <p className="text-xs text-zinc-500">{sub}</p>
    </div>
  );
}
