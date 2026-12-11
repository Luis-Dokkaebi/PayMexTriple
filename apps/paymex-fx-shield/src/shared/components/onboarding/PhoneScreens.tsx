"use client";

import type { Dispatch, ReactNode } from "react";
import { AS_OF_LABEL, DATA_SOURCE, SIM_LABEL } from "../../lib/fxcenter/case";
import type { FxAnalysis, StrategyResult } from "../../lib/fxcenter/engine";
import type { PremiumBreakdown } from "../../lib/fxcenter/premium";
import { GLOSSARY } from "../../lib/fxcenter/glossary";
import { fmtMXN, fmtPct } from "../../lib/format";
import type { ExperienceProfile } from "../../lib/onboarding/experience";
import { PHONE_SCREENS, trackingItems, type PhoneAction, type PhoneState } from "../../lib/onboarding/phone";

export interface ScreenProps {
  state: PhoneState;
  dispatch: Dispatch<PhoneAction>;
  analysis: FxAnalysis;
  premium: PremiumBreakdown;
  profile: ExperienceProfile;
  onDownloadReport: () => void;
}

const BTN_PRIMARY = "min-h-12 w-full rounded-2xl bg-sky-400 px-4 text-base font-semibold text-[#070B14] hover:bg-sky-300 active:scale-[0.99]";
const BTN_SECONDARY = "min-h-12 w-full rounded-2xl border border-white/20 px-4 text-base font-semibold text-zinc-100 hover:bg-white/5";
const CARD = "rounded-2xl border border-white/10 bg-white/[0.04] p-4";
const signed = (n: number) => `${n >= 0 ? "+" : ""}${fmtMXN(n)}`;

function ScreenTitle({ eyebrow, children }: { eyebrow: string; children: ReactNode }) {
  return (
    <header className="mb-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">{eyebrow}</p>
      <h3 className="mt-1 text-2xl font-bold leading-tight text-white">{children}</h3>
    </header>
  );
}

function SourceLine({ analysis }: { analysis: FxAnalysis }) {
  return (
    <p className="text-xs leading-relaxed text-zinc-400">
      Tipo de referencia <span className="tabular-nums text-zinc-200">{analysis.reference.toFixed(4)} MXN/{analysis.input.currency}</span> · {DATA_SOURCE} · {AS_OF_LABEL}.
    </p>
  );
}

export function HomeScreen({ dispatch, profile }: ScreenProps) {
  return (
    <div className="space-y-4">
      <ScreenTitle eyebrow={`Experiencia ${profile.id} · ${profile.audience}`}>Hola. Revisemos tu operación en moneda extranjera.</ScreenTitle>
      <p className="text-sm leading-relaxed text-zinc-300">En unos pasos verás cuántos pesos puede costarte o rendirte el tipo de cambio y qué alternativas existen. Pay Mex analiza; no compra ni vende divisas por ti.</p>
      <ol className="space-y-2">
        {PHONE_SCREENS.slice(1).map((s, i) => (
          <li key={s.id}>
            <button type="button" onClick={() => dispatch({ type: "go", screen: s.id })} className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-left text-sm text-zinc-200 hover:border-sky-400/50">
              <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sky-400/15 tabular-nums text-xs text-sky-200">{i + 1}</span>
              {s.id === "inciso" ? `Inciso ${profile.id} · el documento en formato app` : s.label}
            </button>
          </li>
        ))}
      </ol>
      <p className="rounded-xl bg-white/5 p-3 text-xs text-zinc-300"><strong className="text-zinc-100">En esta vista:</strong> {profile.phoneFocus}</p>
      <button type="button" onClick={() => dispatch({ type: "go", screen: "operacion" })} className={BTN_PRIMARY}>Empezar con el ejemplo</button>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} role="alert" className="mt-1 text-xs text-red-300">{message}</p> : null;
}

export function OperationScreen({ state, dispatch, analysis }: ScreenProps) {
  const { draft, errors } = state;
  const input = "mt-1 min-h-12 w-full rounded-xl border border-white/15 bg-[#0B1120] px-3 tabular-nums text-base text-zinc-100 aria-[invalid=true]:border-red-400";
  const label = "block text-sm font-medium text-zinc-300";
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        dispatch({ type: "submit" });
      }}
      className="space-y-4"
    >
      <ScreenTitle eyebrow="Paso 1 · Tu operación">¿Pagas o cobras en otra moneda?</ScreenTitle>
      <fieldset>
        <legend className={label}>Tipo de operación</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {([["import", "Importo", "Pago a proveedor"], ["export", "Exporto", "Cobro a cliente"]] as const).map(([v, t, s]) => (
            <button key={v} type="button" aria-pressed={draft.side === v} onClick={() => dispatch({ type: "edit", patch: { side: v } })} className={`min-h-14 rounded-xl border px-3 py-2 text-left ${draft.side === v ? "border-sky-400 bg-sky-400/15 text-white" : "border-white/15 text-zinc-300"}`}>
              <span className="block font-semibold">{t}</span>
              <span className="block text-xs text-zinc-400">{s}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <label className={label}>Moneda
        <select value={draft.currency} onChange={(e) => dispatch({ type: "edit", patch: { currency: e.target.value as "CNY" | "USD" } })} className={input}>
          <option value="CNY">Yuan chino (CNY)</option>
          <option value="USD">Dólar (USD)</option>
        </select>
      </label>
      <label className={label}>Monto en {draft.currency}
        <input inputMode="decimal" autoComplete="off" value={draft.amount} aria-invalid={Boolean(errors.amount)} aria-describedby={errors.amount ? "ph-err-amount" : undefined} onChange={(e) => dispatch({ type: "edit", patch: { amount: e.target.value } })} className={input} />
      </label>
      <FieldError id="ph-err-amount" message={errors.amount} />
      <label className={label}>Días hasta el {draft.side === "import" ? "pago" : "cobro"}
        <input inputMode="numeric" autoComplete="off" value={draft.dueDays} aria-invalid={Boolean(errors.dueDays)} aria-describedby={errors.dueDays ? "ph-err-days" : undefined} onChange={(e) => dispatch({ type: "edit", patch: { dueDays: e.target.value } })} className={input} />
      </label>
      <FieldError id="ph-err-days" message={errors.dueDays} />
      <label className={label}>Tu tipo de cambio de presupuesto (opcional)
        <input inputMode="decimal" autoComplete="off" value={draft.budget} placeholder="Déjalo vacío si no lo sabes" aria-invalid={Boolean(errors.budget)} aria-describedby={errors.budget ? "ph-err-budget" : "ph-help-budget"} onChange={(e) => dispatch({ type: "edit", patch: { budget: e.target.value } })} className={input} />
      </label>
      {errors.budget ? <FieldError id="ph-err-budget" message={errors.budget} /> : <p id="ph-help-budget" className="text-xs text-zinc-400">MXN por {draft.currency}. Sirve para saber si un escenario rompe tu margen.</p>}
      <SourceLine analysis={analysis} />
      <button type="submit" className={BTN_PRIMARY}>Calcular mi exposición</button>
    </form>
  );
}

export function ExposureScreen({ analysis, profile, dispatch }: ScreenProps) {
  const { side, currency, amount, dueDays } = analysis.input;
  const onePct = analysis.exposureMxn * 0.01;
  return (
    <div className="space-y-4">
      <ScreenTitle eyebrow="Paso 2 · Exposición">Tu operación vale hoy {fmtMXN(analysis.exposureMxn)}</ScreenTitle>
      <section className={CARD} aria-label="Resumen de exposición">
        <p className="text-xs uppercase tracking-wide text-zinc-400">{side === "import" ? "Pago" : "Cobro"} en {dueDays} días</p>
        <p className="mt-1 tabular-nums text-3xl font-semibold text-white">{amount.toLocaleString("es-MX")} <span className="text-lg text-zinc-400">{currency}</span></p>
        <p className="mt-3 rounded-xl bg-amber-400/10 p-3 text-sm text-amber-100">
          Si el {currency}/MXN {side === "import" ? "sube" : "baja"} 1 %, {side === "import" ? "pagarías" : "recibirías"} <strong className="tabular-nums">{fmtMXN(onePct)}</strong> {side === "import" ? "más" : "menos"}.
        </p>
      </section>
      {profile.showAdvancedMetrics && (
        <dl className="grid grid-cols-2 gap-2 text-sm">
          {[
            ["Volatilidad supuesta", fmtPct(analysis.vol, 1)],
            ["Forward a plazo", analysis.forward.toFixed(4)],
            ["VaR 95 % sin cubrir", fmtMXN(analysis.tail.var95)],
            ["ES 95 % sin cubrir", fmtMXN(analysis.tail.es95)],
          ].map(([k, v]) => (
            <div key={k} className={CARD}><dt className="text-xs text-zinc-400">{k}</dt><dd className="mt-1 tabular-nums text-zinc-100">{v}</dd></div>
          ))}
        </dl>
      )}
      <p className="text-xs leading-relaxed text-zinc-400"><strong className="text-zinc-300">Exposición:</strong> {GLOSSARY.exposure}</p>
      <SourceLine analysis={analysis} />
      <button type="button" onClick={() => dispatch({ type: "next" })} className={BTN_PRIMARY}>Ver escenarios</button>
    </div>
  );
}

const SCENARIO_ROWS = [
  { key: "favorable", label: "Favorable", tone: "border-emerald-400/50 bg-emerald-400/5", text: "text-emerald-200" },
  { key: "central", label: "Central", tone: "border-sky-400/50 bg-sky-400/5", text: "text-sky-200" },
  { key: "adverse", label: "Adverso", tone: "border-amber-400/60 bg-amber-400/5", text: "text-amber-200" },
] as const;

export function ScenariosScreen({ analysis, dispatch, profile }: ScreenProps) {
  const verb = analysis.input.side === "import" ? "Pagarías" : "Recibirías";
  return (
    <div className="space-y-3">
      <ScreenTitle eyebrow="Paso 3 · Escenarios">¿Qué pasa si el tipo de cambio se mueve?</ScreenTitle>
      {SCENARIO_ROWS.map((r) => {
        const p = analysis.scenarios[r.key];
        return (
          <article key={r.key} className={`rounded-2xl border p-4 ${r.tone}`}>
            <p className={`text-xs font-semibold uppercase tracking-wide ${r.text}`}>{r.label}</p>
            <p className="mt-1 text-sm text-zinc-300">{verb} <strong className="tabular-nums text-lg text-white">{fmtMXN(p.valueMxn)}</strong></p>
            <p className="mt-1 text-xs text-zinc-400">Tipo {p.rate.toFixed(4)} · vs. hoy <span className="tabular-nums">{signed(p.vsReferenceMxn)}</span> · vs. presupuesto <span className="tabular-nums">{signed(p.vsBudgetMxn)}</span></p>
          </article>
        );
      })}
      <p className="text-xs leading-relaxed text-zinc-400">
        {profile.showAdvancedMetrics
          ? `Percentiles 5 / 50 / 95 de ${analysis.paths.toLocaleString("es-MX")} trayectorias Monte Carlo, semilla ${analysis.seed}, volatilidad supuesta ${fmtPct(analysis.vol, 1)}.`
          : "Rangos calculados con miles de simulaciones bajo supuestos explícitos."}{" "}
        No son predicciones ni cotizaciones. Signo positivo = mejor para ti.
      </p>
      <button type="button" onClick={() => dispatch({ type: "next" })} className={BTN_PRIMARY}>Comparar alternativas</button>
    </div>
  );
}

function StrategyRow({ s, side, showAdvanced }: { s: StrategyResult; side: "import" | "export"; showAdvanced: boolean }) {
  if (!s.available || !s.outcomes) {
    return (
      <li className="rounded-2xl border border-dashed border-white/15 p-4 text-zinc-400">
        <p className="font-semibold">{s.name} <span className="ml-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase">No aplica</span></p>
        <p className="mt-1 text-xs">{s.availabilityNote}</p>
      </li>
    );
  }
  return (
    <li className={CARD}>
      <p className="font-semibold text-white">{s.name}</p>
      <p className="mt-1 text-xs text-zinc-400">{s.instrument}</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-zinc-400">Costo inicial</dt><dd className="text-right tabular-nums text-zinc-100">{fmtMXN(s.upfrontMxn)}</dd>
        <dt className="text-zinc-400">{side === "import" ? "Costo" : "Ingreso"} adverso</dt><dd className="text-right tabular-nums text-zinc-100">{fmtMXN(s.outcomes.adverse)}</dd>
        {s.residualRatio !== null && (<><dt className="text-zinc-400">Riesgo que queda</dt><dd className="text-right tabular-nums text-zinc-100">{fmtPct(s.residualRatio, 0)}</dd></>)}
        {showAdvanced && s.tail && (<><dt className="text-zinc-400">ES 95 %</dt><dd className="text-right tabular-nums text-zinc-100">{fmtMXN(s.tail.es95)}</dd></>)}
        <dt className="text-zinc-400">Garantía</dt><dd className="text-right text-zinc-200">{s.collateral}</dd>
      </dl>
    </li>
  );
}

export function AlternativesScreen({ analysis, dispatch, profile }: ScreenProps) {
  return (
    <div className="space-y-3">
      <ScreenTitle eyebrow="Paso 4 · Alternativas">Formas de gestionar el riesgo</ScreenTitle>
      <p className="rounded-xl bg-white/5 p-3 text-xs text-zinc-300">Ninguna fila es una recomendación ni una cotización. El precio real solo lo da una contraparte autorizada.</p>
      <ul className="space-y-2">
        {analysis.strategies.map((s) => <StrategyRow key={s.id} s={s} side={analysis.input.side} showAdvanced={profile.showAdvancedMetrics} />)}
      </ul>
      <button type="button" onClick={() => dispatch({ type: "next" })} className={BTN_PRIMARY}>Ver resumen</button>
    </div>
  );
}

export function SummaryScreen({ state, analysis, premium, dispatch, onDownloadReport }: ScreenProps) {
  const { side, currency, amount, dueDays } = analysis.input;
  const confirming = state.review === "confirmando";
  const registered = state.review === "registrada_en_demo";
  return (
    <div className="space-y-4">
      <ScreenTitle eyebrow="Paso 5 · Resumen">Antes de decidir, revisa esto</ScreenTitle>
      <dl className={`${CARD} space-y-2 text-sm`}>
        {[
          ["Operación", `${side === "import" ? "Pago" : "Cobro"} de ${amount.toLocaleString("es-MX")} ${currency} en ${dueDays} días`],
          ["Valor hoy", fmtMXN(analysis.exposureMxn)],
          ["Escenario adverso vs. hoy", signed(analysis.scenarios.adverse.vsReferenceMxn)],
          ["Prima indicativa de opción", `${fmtMXN(premium.totalMxn)} (no vinculante)`],
        ].map(([k, v]) => (
          <div key={k} className="flex items-start justify-between gap-3"><dt className="text-zinc-400">{k}</dt><dd className="text-right tabular-nums text-zinc-100">{v}</dd></div>
        ))}
      </dl>
      <p className="text-xs leading-relaxed text-zinc-400">{GLOSSARY.premiumInsurance} {GLOSSARY.serviceFee}</p>
      <button
        type="button"
        onClick={() => {
          onDownloadReport();
          dispatch({ type: "generateReport" });
        }}
        className={BTN_SECONDARY}
      >
        {state.reportGenerated ? "Descargar reporte otra vez" : "Generar reporte (.md)"}
      </button>
      {!confirming && !registered && (
        <button type="button" onClick={() => dispatch({ type: "requestReview" })} className={BTN_PRIMARY}>Solicitar revisión humana</button>
      )}
      {confirming && (
        <div role="alertdialog" aria-labelledby="ph-confirm-t" aria-describedby="ph-confirm-d" className="rounded-2xl border border-amber-400/60 bg-amber-400/10 p-4">
          <p id="ph-confirm-t" className="font-semibold text-amber-100">¿Registrar la solicitud de revisión?</p>
          <p id="ph-confirm-d" className="mt-1 text-sm text-amber-50/90">Esto es una demostración: la solicitud queda solo en esta pantalla y <strong>no se envía a ninguna persona</strong>. No se contrata nada ni se mueve dinero.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => dispatch({ type: "cancelReview" })} className={BTN_SECONDARY}>Cancelar</button>
            <button type="button" onClick={() => dispatch({ type: "confirmReview" })} className={BTN_PRIMARY}>Sí, registrar</button>
          </div>
        </div>
      )}
      {registered && <p role="status" className="rounded-xl bg-white/5 p-3 text-sm text-zinc-200">Solicitud registrada solo en esta demo. Para una revisión real, usa el formulario de contacto de la página.</p>}
    </div>
  );
}

const TRACK_STYLE = {
  hecho: { dot: "bg-emerald-400", label: "Hecho" },
  pendiente: { dot: "bg-amber-400", label: "Pendiente" },
  "no-disponible": { dot: "bg-zinc-600", label: "No disponible" },
} as const;

export function TrackingScreen({ state }: ScreenProps) {
  return (
    <div className="space-y-4">
      <ScreenTitle eyebrow="Paso 6 · Seguimiento">Estado de tu análisis</ScreenTitle>
      <ol className="relative space-y-4 border-l border-white/10 pl-5">
        {trackingItems(state).map((t) => (
          <li key={t.label} className="relative">
            <span aria-hidden className={`absolute -left-[26px] top-1.5 h-3 w-3 rounded-full ring-4 ring-[#0B1120] ${TRACK_STYLE[t.status].dot}`} />
            <p className="text-sm font-semibold text-white">{t.label} <span className="ml-1 text-xs font-normal text-zinc-400">· {TRACK_STYLE[t.status].label}</span></p>
            <p className="text-xs text-zinc-400">{t.note}</p>
          </li>
        ))}
      </ol>
      <p className="text-center tabular-nums text-[11px] text-amber-300">{SIM_LABEL}</p>
    </div>
  );
}
