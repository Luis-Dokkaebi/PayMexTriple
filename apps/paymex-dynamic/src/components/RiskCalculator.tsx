"use client";

import { useState } from "react";
import { AS_OF_LABEL, DATA_SOURCE, SIM_LABEL } from "@/shared/lib/fxcenter/case";
import { buildClientSummary } from "@/shared/lib/fxcenter/report";
import { spotOf, volOf, foreignRate, type ForeignCurrency } from "@/shared/lib/fxcenter/engine";
import { fmtMXN, fmtPct } from "@/shared/lib/format";
import { FxTopBar } from "@/shared/components/fx/FxTopBar";
import { PhoneFrame } from "@/shared/components/fx/PhoneFrame";
import { ScenarioFan } from "@/shared/components/fx/ScenarioFan";
import { ScenarioCards } from "@/shared/components/fx/ScenarioCards";
import { StrategyTable } from "@/shared/components/fx/StrategyTable";
import { ExposureCard } from "@/shared/components/fx/ExposureCard";
import { DecisionPanel } from "@/shared/components/fx/DecisionPanel";
import { DataGate, DataStatePicker, type DataState } from "@/shared/components/fx/DataState";
import { Term } from "@/shared/components/fx/Term";
import { downloadText, useFxCenter } from "@/shared/components/fx/useFxCenter";

const MAX_AMOUNT = 100_000_000;
/** Presupuesto por defecto al cambiar de moneda: el tipo que la empresa usó en su plan anual (demo). */
const DEFAULT_BUDGET: Record<ForeignCurrency, number> = { CNY: 2.7, USD: 19.4 };
const JOURNEY = ["Operación", "Riesgo", "Escenarios", "Costo", "Resumen"] as const;

interface Draft { side: "import" | "export"; currency: ForeignCurrency; amount: string; dueDays: string }

function validateDraft(d: Draft): { amount: number; dueDays: number } | string {
  const amount = Number(d.amount.replace(/[,\s]/g, ""));
  const dueDays = Number(d.dueDays);
  if (!Number.isFinite(amount) || amount <= 0) return "Escribe un monto mayor que cero.";
  if (amount > MAX_AMOUNT) return "La demo acepta montos de hasta 100 millones.";
  if (!Number.isInteger(dueDays) || dueDays < 1 || dueDays > 366) return "El plazo debe estar entre 1 y 366 días.";
  return { amount, dueDays };
}

/** Link C: el cliente entiende su riesgo en lenguaje claro antes de ver cualquier modelo. */
export function RiskCalculator() {
  const center = useFxCenter();
  const [draft, setDraft] = useState<Draft>({ side: "import", currency: "CNY", amount: "1800000", dueDays: "60" });
  const [formError, setFormError] = useState<string | null>(null);
  const [state, setState] = useState<DataState>("simulacion");
  const [showCompare, setShowCompare] = useState(false);
  const [copied, setCopied] = useState(false);
  const { analysis, premium, input } = center;
  const step = !analysis ? 0 : center.approval.status !== "por_analizar" ? 4 : showCompare ? 3 : 2;

  function calculate(e: React.FormEvent) {
    e.preventDefault();
    const v = validateDraft(draft);
    if (typeof v === "string") return setFormError(v);
    setFormError(null);
    center.setInput({ side: draft.side, currency: draft.currency, amount: v.amount, dueDays: v.dueDays, budgetRate: DEFAULT_BUDGET[draft.currency] });
    document.getElementById("mi-riesgo-escenarios")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const summary = analysis && premium ? buildClientSummary(analysis, premium) : "";
  async function copy() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      setCopied(false);
      downloadText("resumen-riesgo-paymex.md", summary);
    }
  }

  const field = "mt-1 w-full rounded-lg border border-white/15 bg-[#0B1120] px-3 py-2 text-sm text-zinc-100";
  return (
    <section id="mi-riesgo" aria-labelledby="mi-riesgo-title" className="bg-[#070B14] text-zinc-100">
      <FxTopBar module="Centro de Riesgo Cambiario" current="C" profile="Cliente importador (demo)" permissions="consulta y simulación" />
      <div className="mx-auto grid max-w-[1800px] gap-8 px-4 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(340px,32%)] lg:px-8">
        <div className="min-w-0 space-y-6">
          <header>
            <p className="font-mono text-xs uppercase tracking-wide text-sky-300">Experiencia de cliente — C</p>
            <h2 id="mi-riesgo-title" className="mt-1 text-3xl font-bold">¿Cuánto puede costarte el tipo de cambio?</h2>
            <p className="mt-2 max-w-2xl text-zinc-300">Si pagas en yuanes o dólares dentro de unas semanas, no sabes hoy cuántos pesos vas a necesitar. Pay Mex calcula un rango razonable y lo que costaría acotarlo. No compra ni vende divisas por ti.</p>
          </header>

          <form onSubmit={calculate} noValidate aria-describedby="form-help" className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs text-zinc-400">Operación
              <select value={draft.side} onChange={(e) => setDraft({ ...draft, side: e.target.value as Draft["side"] })} className={field}>
                <option value="import">Importo (pago)</option>
                <option value="export">Exporto (cobro)</option>
              </select>
            </label>
            <label className="text-xs text-zinc-400">Moneda
              <select value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value as ForeignCurrency })} className={field}>
                <option value="CNY">Yuan (CNY)</option>
                <option value="USD">Dólar (USD)</option>
              </select>
            </label>
            <label className="text-xs text-zinc-400">Monto en {draft.currency}
              <input inputMode="decimal" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} aria-invalid={formError !== null} className={`${field} font-mono`} />
            </label>
            <label className="text-xs text-zinc-400">Días al pago
              <input inputMode="numeric" value={draft.dueDays} onChange={(e) => setDraft({ ...draft, dueDays: e.target.value })} aria-invalid={formError !== null} className={`${field} font-mono`} />
            </label>
            <p id="form-help" className="text-xs text-zinc-400 sm:col-span-2 lg:col-span-4">
              Tipo de referencia: <span className="font-mono text-zinc-200">{spotOf(draft.currency, input.market).toFixed(4)} MXN/{draft.currency}</span> · {DATA_SOURCE} · {AS_OF_LABEL}.
            </p>
            {formError && <p role="alert" className="text-sm text-red-300 sm:col-span-2 lg:col-span-4">{formError}</p>}
            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
              <button type="submit" className="rounded-full bg-sky-400 px-5 py-2.5 text-sm font-semibold text-[#070B14] hover:bg-sky-300">Calcular mi riesgo</button>
              <a href="#mi-riesgo-escenarios" className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:bg-white/5">Ver escenarios</a>
              <a href="#decision" className="rounded-full border border-emerald-400/60 px-5 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-400/10">Preparar una revisión con un especialista</a>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="rounded-full bg-amber-400/15 px-3 py-1 font-mono text-[11px] font-semibold text-amber-200">{SIM_LABEL}</p>
            <DataStatePicker value={state} onChange={setState} />
          </div>

          <DataGate state={state}>
            {center.error && <p role="alert" className="rounded-xl border border-red-400/60 p-3 text-sm text-red-200">{center.error}</p>}
            {analysis && premium && (
              <div className="space-y-6">
                <div id="mi-riesgo-escenarios" className="scroll-mt-24 space-y-3">
                  <h3 className="text-xl font-semibold">Tres escenarios para tu pago</h3>
                  <ScenarioCards analysis={analysis} />
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3">
                    <ScenarioFan pair={`${input.currency}/MXN`} unit={`MXN por ${input.currency}`} spot={analysis.reference} vol={volOf(input.currency, input.market)} drift={input.market.rMxn - foreignRate(input.currency, input.market)} budget={input.budgetRate} horizon={Math.min(90, Math.max(30, Math.ceil(input.dueDays / 30) * 30))} />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="text-xs text-zinc-400">Fijar hoy el tipo a {input.dueDays} días (<Term k="points">puntos forward</Term>)</p>
                    <p className="mt-1 font-mono text-xl">{analysis.forward.toFixed(4)} <span className="text-xs text-zinc-400">(+{analysis.forwardPoints.toFixed(4)})</span></p>
                    <p className="mt-1 text-xs text-zinc-400">Viene de la diferencia de tasas entre México y {input.currency === "CNY" ? "China" : "EE. UU."}; no es una comisión ni un pronóstico.</p>
                  </article>
                  <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="text-xs text-zinc-400"><Term k="premium">Prima indicativa no vinculante</Term> para acotar el peor caso</p>
                    <p className="mt-1 font-mono text-xl">{fmtMXN(premium.totalMxn)} <span className="text-xs text-zinc-400">({fmtPct(premium.pctOfExposure, 2)} del valor)</span></p>
                    <p className="mt-1 text-xs text-zinc-400">Precio final solo de una institución autorizada, tras revisar tu caso.</p>
                  </article>
                </div>

                {showCompare && (
                  <div id="mi-riesgo-comparar" className="space-y-2">
                    <h3 className="text-xl font-semibold">Alternativas, lado a lado</h3>
                    <StrategyTable strategies={analysis.strategies} side={input.side} compact />
                  </div>
                )}

                <ExposureCard analysis={analysis} status={center.approval.status} />
                <DecisionPanel
                  center={center}
                  onSimulate={() => document.getElementById("mi-riesgo-escenarios")?.scrollIntoView({ behavior: "smooth" })}
                  onCompare={() => setShowCompare(true)}
                  onReport={() => downloadText("resumen-riesgo-paymex.md", summary)}
                />

                <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h3 className="font-semibold">Resumen para compartir con tu CFO</h3>
                  <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 font-mono text-[11px] text-zinc-300">{summary}</pre>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={copy} className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold hover:bg-white/5">{copied ? "Copiado" : "Copiar resumen"}</button>
                    <button type="button" onClick={() => downloadText("resumen-riesgo-paymex.md", summary)} className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold hover:bg-white/5">Descargar (.md)</button>
                  </div>
                </article>
              </div>
            )}
          </DataGate>
        </div>

        <aside aria-label="Recorrido del cliente en el teléfono" className="hidden lg:sticky lg:top-6 lg:block lg:self-start">
          <PhoneFrame title="Recorrido del cliente en móvil">
            <ol aria-label="Pasos del recorrido" className="mb-3 grid grid-cols-5 gap-1">
              {JOURNEY.map((j, i) => (
                <li key={j} aria-current={i === step ? "step" : undefined} className="text-center text-[9px] text-zinc-400">
                  <span aria-hidden className={`mb-1 block h-1 rounded-full ${i <= step ? "bg-sky-400" : "bg-white/10"}`} />{j}
                </li>
              ))}
            </ol>
            {analysis && premium ? (
              <div className="space-y-3 text-sm">
                <p className="text-xs text-zinc-400">Hola. Tu pago de <strong className="text-zinc-100">{input.amount.toLocaleString("es-MX")} {input.currency}</strong> vence en {input.dueDays} días.</p>
                <ExposureCard analysis={analysis} status={center.approval.status} compact />
                <ScenarioCards analysis={analysis} compact />
                <p className="rounded-xl bg-white/5 p-3 text-xs">Fijarlo hoy: <span className="font-mono">{analysis.forward.toFixed(4)}</span> · prima indicativa <span className="font-mono">{fmtMXN(premium.totalMxn)}</span></p>
                <a href="#decision" className="block rounded-full bg-sky-400 px-4 py-2 text-center text-xs font-semibold text-[#070B14]">Preparar revisión con especialista</a>
                <p className="text-center font-mono text-[10px] text-amber-300">{SIM_LABEL}</p>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">Completa tu operación para ver tu riesgo.</p>
            )}
          </PhoneFrame>
        </aside>
      </div>
    </section>
  );
}
