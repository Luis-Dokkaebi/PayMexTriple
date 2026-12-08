"use client";

import { useMemo, useState } from "react";
import { DEFAULT_LAB_INPUT, histogram, labAnalysis, optimizeMix, settleAt, zeroCostCollar, type LabInput, type LabStrategyId } from "@/shared/lib/hedgeLab";
import { fmtMXN, fmtPct, fmtRate, fmtUSD } from "@/shared/lib/format";
import { NumberField, Segmented } from "@/shared/components/Field";
import { LineChart } from "@/shared/components/LineChart";
import { Tag } from "@/shared/components/Tag";

const INVOICES = [
  { id: "EX-2026-89", side: "export", amountUsd: 250_000, days: 60, spot: 19 },
  { id: "EX-2026-102", side: "export", amountUsd: 600_000, days: 30, spot: 19 },
  { id: "IM-2026-14", side: "import", amountUsd: 120_000, days: 90, spot: 19 },
] as const;

const COLORS: Record<LabStrategyId, string> = { none: "#EF4444", forward: "#059669", option: "#2563EB", collar: "#A855F7", factoring: "#F59E0B" };
const BINS = 36;

export function InvoiceLab() {
  const [invoiceId, setInvoiceId] = useState<string>(INVOICES[0].id);
  const [input, setInput] = useState<LabInput>(() => withCollar({ ...DEFAULT_LAB_INPUT }, 18.7));
  const [protect, setProtect] = useState(18.7);
  const [compare, setCompare] = useState<LabStrategyId>("collar");
  const [maxForward, setMaxForward] = useState(60);
  const [budget, setBudget] = useState(0);

  function withCollar(base: LabInput, k: number): LabInput {
    try {
      const c = zeroCostCollar(base, k);
      return { ...base, putStrike: c.putStrike, callStrike: c.callStrike };
    } catch {
      return base;
    }
  }

  const update = (patch: Partial<LabInput>, k = protect) => setInput((p) => withCollar({ ...p, ...patch }, k));

  function pickInvoice(id: string) {
    const inv = INVOICES.find((i) => i.id === id)!;
    const k = inv.side === "export" ? +(inv.spot * 0.985).toFixed(2) : +(inv.spot * 1.015).toFixed(2);
    setInvoiceId(id);
    setProtect(k);
    update({ side: inv.side, amountUsd: inv.amountUsd, days: inv.days, spot: inv.spot, strike: inv.spot }, k);
  }

  const result = useMemo(() => {
    try {
      const a = labAnalysis(input);
      const mix = optimizeMix(input, { maxForward: maxForward / 100, premiumBudgetMxn: budget });
      return { ok: true as const, a, mix };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Entrada inválida" };
    }
  }, [input, maxForward, budget]);

  const isExport = input.side === "export";

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_1fr]">
        <form className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900" onSubmit={(e) => e.preventDefault()} aria-label="Factura a analizar">
          <label className="block text-sm">
            <span className="font-medium">Factura</span>
            <select value={invoiceId} onChange={(e) => pickInvoice(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono dark:border-zinc-700 dark:bg-zinc-950">
              {INVOICES.map((i) => (
                <option key={i.id} value={i.id}>#{i.id} · {i.side === "export" ? "cobro" : "pago"} USD {i.amountUsd.toLocaleString("en-US")} · {i.days} d</option>
              ))}
            </select>
          </label>
          <Segmented label="Operación" value={input.side} options={[{ value: "export", label: "Exportación" }, { value: "import", label: "Importación" }]} onChange={(v) => update({ side: v })} />
          <NumberField id="inv-amt" label="Monto" suffix="USD" step={10000} min={1} value={input.amountUsd} onChange={(v) => update({ amountUsd: v })} />
          <Segmented label="Vencimiento" value={input.days} options={[30, 60, 90].map((d) => ({ value: d, label: `${d} días` }))} onChange={(v) => update({ days: v })} />
          <NumberField id="inv-spot" label="Tipo de cambio actual" suffix="MXN/USD" step={0.05} min={0.01} value={input.spot} onChange={(v) => update({ spot: v, strike: v })} />
          <NumberField id="inv-vol" label="Volatilidad implícita" suffix="% anual" step={1} min={1} value={Math.round(input.vol * 1000) / 10} onChange={(v) => update({ vol: v / 100 })} />
          <NumberField
            id="inv-k"
            label={isExport ? "Piso del collar (put)" : "Techo del collar (call)"}
            suffix="MXN/USD"
            step={0.05}
            min={0.01}
            value={protect}
            onChange={(v) => {
              setProtect(v);
              update({}, v);
            }}
            hint={`Collar de costo cero: el otro strike se calcula solo (${isExport ? "techo" : "piso"} ${fmtRate(isExport ? input.callStrike : input.putStrike)}).`}
          />
          {isExport && (
            <NumberField id="inv-adv" label="Anticipo de factoraje" suffix="%" step={5} min={0} max={100} value={Math.round(input.factoringAdvance * 100)} onChange={(v) => update({ factoringAdvance: v / 100 })} hint={`Tasa de descuento demostrativa ${fmtPct(input.factoringRate, 0)} anual.`} />
          )}
          <p className="text-xs text-zinc-500">Carga de CFDI/XML: <Tag kind="Próximamente" /></p>
        </form>

        <div className="min-w-0 space-y-4" aria-live="polite">
          {!result.ok ? (
            <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800 dark:bg-red-950/40 dark:text-red-200">{result.error}. Corrige los campos para recalcular.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-lg bg-pm-deep px-3 py-1 font-mono text-white">#{invoiceId}</span>
                <span>{fmtUSD(input.amountUsd)} · {input.days} días · {fmtRate(input.spot)} · forward {fmtRate(result.a.forward)}</span>
                <Tag kind="Demostrativo" label="Demostrativo — no es cotización" />
              </div>
              <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                <table className="w-full min-w-[720px] text-sm">
                  <caption className="sr-only">Comparativa de escenarios de cobertura</caption>
                  <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-950">
                    <tr>
                      <th scope="col" className="px-3 py-2">Escenario</th>
                      <th scope="col" className="px-3 py-2">{isExport ? "Recibes" : "Pagas"} · p5</th>
                      <th scope="col" className="px-3 py-2">Mediana</th>
                      <th scope="col" className="px-3 py-2">p95</th>
                      <th scope="col" className="px-3 py-2">VaR 95 %</th>
                      <th scope="col" className="px-3 py-2">CVaR 95 %</th>
                      <th scope="col" className="px-3 py-2">Costo</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {result.a.strategies.map((s) => (
                      <tr key={s.id} className={`border-t border-zinc-200 dark:border-zinc-800 ${!s.applicable ? "opacity-50" : ""}`}>
                        <th scope="row" className="px-3 py-2 text-left font-sans font-medium">
                          <span aria-hidden className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: COLORS[s.id] }} />
                          {s.label}
                          {s.id === "collar" && <span className="block text-xs font-normal text-zinc-500">{fmtRate(input.putStrike)} – {fmtRate(input.callStrike)}</span>}
                        </th>
                        {s.applicable ? (
                          <>
                            <td className="px-3 py-2">{fmtMXN(s.p5)}</td>
                            <td className="px-3 py-2">{fmtMXN(s.p50)}</td>
                            <td className="px-3 py-2">{fmtMXN(s.p95)}</td>
                            <td className="px-3 py-2">{fmtMXN(s.var95)}</td>
                            <td className="px-3 py-2">{fmtMXN(s.es95)}</td>
                            <td className="px-3 py-2">{s.id === "none" ? "—" : fmtMXN(s.costMxn)}</td>
                          </>
                        ) : (
                          <td colSpan={6} className="px-3 py-2 font-sans text-xs">No aplica a importaciones (se usa para cuentas por cobrar).</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="border-t border-zinc-200 px-3 py-2 text-xs text-zinc-500 dark:border-zinc-800">
                  4,000 trayectorias Monte Carlo. VaR/CVaR = pérdida frente al valor de hoy ({fmtMXN(result.a.reference)}). Costo negativo = a tu favor (puntos forward o prima neta recibida).
                </p>
              </div>
              <div className="rounded-2xl border-2 border-pm-accent/50 p-4">
                <p className="text-xs italic text-zinc-600 dark:text-zinc-300">Una cobertura real funciona incluso si nuestra predicción falla.</p>
                <p className="mt-1 text-sm font-semibold">La cobertura no depende de adivinar (Teorema B.1)</p>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full min-w-[480px] text-sm">
                    <thead className="text-left text-xs uppercase text-zinc-500">
                      <tr>
                        <th scope="col" className="py-1">Si el dólar termina en</th>
                        {(["none", "forward", "option", "collar"] as const).map((id) => <th key={id} scope="col" className="py-1">{result.a.strategies.find((s) => s.id === id)!.label}</th>)}
                      </tr>
                    </thead>
                    <tbody className="font-mono">
                      {[17, 21].map((st) => (
                        <tr key={st} className="border-t border-zinc-200 dark:border-zinc-800">
                          <th scope="row" className="py-1 text-left">{fmtRate(st)}</th>
                          {(["none", "forward", "option", "collar"] as const).map((id) => <td key={id} className="py-1">{fmtMXN(settleAt(input, id, st))}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {result.ok && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Distribution analysis={result.a} compare={compare} setCompare={setCompare} isExport={isExport} />
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="font-semibold">Mezcla óptima (mínimo CVaR 95 %)</p>
            <p className="mt-1 text-xs text-zinc-500">Rockafellar-Uryasev resuelto por búsqueda en rejilla de 10 % sobre {result.mix.evaluated} mezclas.</p>
            <div className="mt-4 space-y-3">
              <label className="block text-sm">
                <span className="flex justify-between"><span>Línea de crédito para forwards</span><span className="font-mono">{maxForward} % de la factura</span></span>
                <input type="range" min={0} max={100} step={10} value={maxForward} onChange={(e) => setMaxForward(Number(e.target.value))} className="w-full accent-emerald-600" />
              </label>
              <label className="block text-sm">
                <span className="flex justify-between"><span>Presupuesto máximo de prima</span><span className="font-mono">{fmtMXN(budget)}</span></span>
                <input type="range" min={0} max={Math.max(50_000, Math.round(input.amountUsd * input.spot * 0.03))} step={5000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="w-full accent-emerald-600" />
              </label>
            </div>
            <div className="mt-4 flex h-8 overflow-hidden rounded-lg text-xs font-semibold text-white" aria-label="Composición de la mezcla">
              {([["forward", "Forward"], ["collar", "Collar"], ["option", "Opción"], ["none", "Sin cubrir"]] as const).map(([k, label]) =>
                result.mix.weights[k] > 0 ? (
                  <div key={k} className="flex items-center justify-center" style={{ width: `${result.mix.weights[k] * 100}%`, background: COLORS[k] }}>
                    {Math.round(result.mix.weights[k] * 100)} % {label}
                  </div>
                ) : null,
              )}
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
              <div><dt className="text-xs text-zinc-500">CVaR 95 %</dt><dd className="font-mono">{fmtMXN(result.mix.es95)}</dd></div>
              <div><dt className="text-xs text-zinc-500">VaR 95 %</dt><dd className="font-mono">{fmtMXN(result.mix.var95)}</dd></div>
              <div><dt className="text-xs text-zinc-500">Prima neta</dt><dd className="font-mono">{fmtMXN(result.mix.costMxn)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-zinc-500">Sin límite de crédito, el mínimo CVaR es 100 % forward. La línea de crédito del banco es lo que obliga a combinar instrumentos.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Distribution({ analysis, compare, setCompare, isExport }: { analysis: ReturnType<typeof labAnalysis>; compare: LabStrategyId; setCompare: (v: LabStrategyId) => void; isExport: boolean }) {
  const none = analysis.strategies.find((s) => s.id === "none")!;
  const other = analysis.strategies.find((s) => s.id === compare)!;
  const all = [...none.values, ...other.values];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const toPoints = (vals: number[]) => histogram(vals, lo, hi, BINS).map((b) => ({ x: b.x, y: (b.count / vals.length) * 100 }));
  const options = analysis.strategies.filter((s) => s.id !== "none" && s.applicable).map((s) => ({ value: s.id, label: s.label }));
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="font-semibold">Distribución de resultados a {Math.round(analysis.years * 365)} días</p>
      <div className="my-3"><Segmented label="Comparar contra" value={compare} options={options} onChange={setCompare} /></div>
      <LineChart
        title="Distribución Monte Carlo"
        description={`Frecuencia de los MXN ${isExport ? "recibidos" : "pagados"} sin cobertura y con ${other.label}. La cobertura recorta la cola de pérdidas.`}
        series={[
          { label: "Sin cobertura", color: COLORS.none, points: toPoints(none.values) },
          { label: other.label, color: COLORS[compare], points: toPoints(other.values) },
        ]}
        xFormat={(x) => `$${(x / 1_000_000).toFixed(2)}M`}
        yFormat={(y) => `${y.toFixed(0)} %`}
        xLabel={`MXN ${isExport ? "recibidos" : "pagados"} al vencimiento`}
        markerX={{ x: analysis.reference, label: "valor hoy" }}
        height={260}
      />
      <p className="mt-2 text-xs text-zinc-500">{isExport ? "Cola de pérdidas: a la izquierda." : "Cola de pérdidas: a la derecha."} Forward concentra todo en un solo valor.</p>
    </div>
  );
}
