"use client";

import { useMemo, useState } from "react";
import { compareStrategies, DEFAULT_HEDGE_INPUT, payoffSeries, resolveForward, type HedgeInput } from "../lib/hedge";
import { fmtMXN, fmtPct, fmtRate, fmtUSD } from "../lib/format";
import { NumberField, Segmented } from "./Field";
import { LineChart } from "./LineChart";
import { Tag } from "./Tag";

const COLORS = { none: "#ef4444", forward: "#19C37D", option: "#C8A24A" } as const;

interface HedgeCalculatorProps {
  initial?: Partial<HedgeInput>;
  /** Vista compacta (tarjeta Pay Mex Risk del Link C). */
  compact?: boolean;
  idPrefix?: string;
}

/** Calculadora de decisión: sin cobertura vs forward vs opción (Garman-Kohlhagen en el cliente). */
export function HedgeCalculator({ initial, compact = false, idPrefix = "calc" }: HedgeCalculatorProps) {
  const [input, setInput] = useState<HedgeInput>({ ...DEFAULT_HEDGE_INPUT, ...initial });
  const [customPoints, setCustomPoints] = useState(false);
  const set = <K extends keyof HedgeInput>(k: K, v: HedgeInput[K]) => setInput((prev) => ({ ...prev, [k]: v }));

  const result = useMemo(() => {
    try {
      const effective = customPoints ? input : { ...input, forwardPoints: undefined };
      return { ok: true as const, cmp: compareStrategies(effective), payoff: payoffSeries(effective), effective };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Entrada inválida" };
    }
  }, [input, customPoints]);

  const derivedPoints = Number.isFinite(input.spot) && Number.isFinite(input.days)
    ? resolveForward({ ...input, forwardPoints: undefined }) - input.spot
    : 0;
  const isExport = input.side === "export";
  const valueWord = isExport ? "MXN que recibes" : "MXN que pagas";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,320px)_1fr]">
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()} aria-label="Parámetros de la calculadora">
        <Segmented
          label="Operación"
          value={input.side}
          options={[
            { value: "export", label: "Exporto (cobro USD)" },
            { value: "import", label: "Importo (pago USD)" },
          ]}
          onChange={(v) => set("side", v)}
        />
        <NumberField id={`${idPrefix}-amt`} label="Monto" suffix="USD" value={input.amountUsd} step={1000} min={1} onChange={(v) => set("amountUsd", v)} />
        <NumberField id={`${idPrefix}-spot`} label="Tipo de cambio spot" suffix="MXN/USD" value={input.spot} step={0.05} min={0.01} onChange={(v) => set("spot", v)} />
        <Segmented
          label="Plazo"
          value={input.days}
          options={[30, 60, 90].map((d) => ({ value: d, label: `${d} días` }))}
          onChange={(v) => set("days", v)}
        />
        {!compact && (
          <>
            <NumberField
              id={`${idPrefix}-pts`}
              label="Puntos forward"
              suffix="MXN"
              step={0.01}
              value={customPoints ? input.forwardPoints ?? derivedPoints : Number(derivedPoints.toFixed(4))}
              onChange={(v) => {
                setCustomPoints(true);
                set("forwardPoints", v);
              }}
              hint={
                <>
                  Default: diferencial de tasas demostrativo MXN {fmtPct(input.rDomestic)} vs USD {fmtPct(input.rForeign)}.{" "}
                  {customPoints && (
                    <button type="button" className="underline" onClick={() => setCustomPoints(false)}>
                      Restablecer
                    </button>
                  )}
                </>
              }
            />
            <NumberField id={`${idPrefix}-vol`} label="Volatilidad implícita" suffix="% anual" step={1} min={1} value={Math.round(input.vol * 1000) / 10} onChange={(v) => set("vol", v / 100)} />
          </>
        )}
        <NumberField id={`${idPrefix}-k`} label="Strike de la opción" suffix="MXN/USD" step={0.05} min={0.01} value={input.strike} onChange={(v) => set("strike", v)} />
        <Tag kind="Demostrativo" label="Demostrativo — no es una cotización" />
      </form>

      <div className="min-w-0 space-y-6" aria-live="polite">
        {!result.ok ? (
          <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800 dark:bg-red-950/40 dark:text-red-200">
            {result.error}. Corrige los campos para recalcular.
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Forward implícito" value={fmtRate(result.cmp.forward)} />
              <Stat label={`Prima por USD (${isExport ? "put" : "call"})`} value={fmtMXN(result.cmp.premiumPerUsd, 4)} />
              <Stat label="Exposición hoy" value={`${fmtUSD(input.amountUsd)} · ${fmtMXN(input.amountUsd * input.spot)}`} />
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
              <table className="w-full min-w-[560px] text-sm">
                <caption className="sr-only">Comparación de estrategias ({valueWord})</caption>
                <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-900">
                  <tr>
                    <th scope="col" className="px-3 py-2">Estrategia</th>
                    <th scope="col" className="px-3 py-2">Pesimista ({fmtRate(result.cmp.rates.pesimista)})</th>
                    <th scope="col" className="px-3 py-2">Central ({fmtRate(result.cmp.rates.central)})</th>
                    <th scope="col" className="px-3 py-2">Optimista ({fmtRate(result.cmp.rates.optimista)})</th>
                    <th scope="col" className="px-3 py-2">Costo de protección</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {result.cmp.strategies.map((s) => (
                    <tr key={s.id} className="border-t border-zinc-200 dark:border-zinc-800">
                      <th scope="row" className="px-3 py-2 text-left font-sans font-medium">
                        <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: COLORS[s.id] }} aria-hidden />
                        {s.label}
                        <span className="block text-xs font-normal text-zinc-500">{s.note}</span>
                      </th>
                      <td className="px-3 py-2">{fmtMXN(s.scenarios.pesimista)}</td>
                      <td className="px-3 py-2">{fmtMXN(s.scenarios.central)}</td>
                      <td className="px-3 py-2">{fmtMXN(s.scenarios.optimista)}</td>
                      <td className="px-3 py-2">
                        {s.id === "none" ? "—" : fmtMXN(s.protectionCost)}
                        {s.id === "forward" && s.protectionCost < 0 && <span className="block text-xs text-zinc-500">a tu favor (puntos forward)</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-zinc-200 px-3 py-2 text-xs text-zinc-500 dark:border-zinc-800">
                Columnas = {valueWord}. Escenarios: percentiles 5 / 50 / 95 de 4,000 trayectorias Monte Carlo.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Stat label="VaR 95 % sin cubrir" value={fmtMXN(result.cmp.risk.var95)} hint="Pérdida que solo se supera en 5 % de los escenarios." />
              <Stat label="Expected Shortfall 95 % sin cubrir" value={fmtMXN(result.cmp.risk.es95)} hint="Pérdida promedio dentro de ese peor 5 %." />
            </div>

            {!compact && (
              <LineChart
                title="Gráfica de pago (payoff) al vencimiento"
                description={`${valueWord} según el tipo de cambio al vencimiento para sin cobertura, forward y opción.`}
                series={result.payoff.map((s) => ({ label: s.label, color: COLORS[s.id], points: s.points }))}
                xFormat={(x) => x.toFixed(2)}
                yFormat={(y) => `$${(y / 1_000_000).toFixed(2)}M`}
                xLabel="Tipo de cambio al vencimiento (MXN/USD)"
                markerX={{ x: input.spot, label: "spot" }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-base font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
