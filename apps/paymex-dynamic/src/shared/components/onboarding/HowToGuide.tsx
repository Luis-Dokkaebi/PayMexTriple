"use client";

import { DEMO_CASE } from "../../lib/fxcenter/case";
import { GLOSSARY } from "../../lib/fxcenter/glossary";
import type { ExperienceProfile } from "../../lib/onboarding/experience";
import { GUIDE_LENGTH, GUIDE_STEPS, STEP_STATUS_LABEL, guideProgress, isLastStep, nextStep, previousStep, statusSummary, type GuideTerm, type StepStatus } from "../../lib/onboarding/guide";
import { Modal } from "../Modal";

const TERM_LABEL: Record<GuideTerm, string> = {
  exposure: "Exposición",
  vol: "Volatilidad",
  forward: "Forward",
  future: "Futuro",
  option: "Opción",
  swap: "Swap",
  premium: "Prima",
  var: "VaR",
  es: "Expected Shortfall",
  counterparty: "Contraparte",
};

const STATUS_STYLE: Record<StepStatus, string> = {
  disponible: "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  simulado: "border-sky-600 bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  "no-implementado": "border-zinc-500 bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

interface HowToGuideProps {
  open: boolean;
  onClose: () => void;
  /** El paso vive en el componente padre: se conserva al cerrar y reabrir, pero no se guarda al salir de la página. */
  step: number;
  onStep: (n: number) => void;
  profile: ExperienceProfile;
  onOpenPhone: () => void;
}

const BTN = "min-h-11 rounded-full px-4 text-sm font-semibold";

/** Guía de uso paso a paso con progreso, glosario visible (no solo al pasar el cursor) y ejemplo precargado. */
export function HowToGuide({ open, onClose, step, onStep, profile, onOpenPhone }: HowToGuideProps) {
  const s = GUIDE_STEPS[step];
  const summary = statusSummary();
  const goToSection = () => {
    if (!s.anchor) return;
    const target = profile.anchors[s.anchor];
    onClose();
    requestAnimationFrame(() => document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <Modal open={open} onClose={onClose} title="Cómo usar la plataforma" wide>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3 text-sm">
            <p className="font-mono text-zinc-500">Paso {step + 1} de {GUIDE_LENGTH}</p>
            <p className="text-xs text-zinc-500">{summary.disponible} disponibles · {summary.simulado} simulados · {summary["no-implementado"]} pendientes</p>
          </div>
          <div role="progressbar" aria-label="Avance de la guía" aria-valuemin={1} aria-valuemax={GUIDE_LENGTH} aria-valuenow={step + 1} className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div className="h-full rounded-full bg-pm-accent transition-[width] duration-300" style={{ width: `${guideProgress(step) * 100}%` }} />
          </div>

          <ol aria-label="Todos los pasos" className="mt-4 flex flex-wrap gap-1.5">
            {GUIDE_STEPS.map((g, i) => (
              <li key={g.n}>
                <button
                  type="button"
                  aria-current={i === step ? "step" : undefined}
                  aria-label={`Paso ${g.n}: ${g.title} (${STEP_STATUS_LABEL[g.status]})`}
                  onClick={() => onStep(i)}
                  className={`grid h-9 w-9 place-items-center rounded-full border font-mono text-xs ${i === step ? "border-pm-deep bg-pm-deep text-white dark:border-pm-accent dark:bg-pm-accent dark:text-pm-ink" : g.status === "no-implementado" ? "border-dashed border-zinc-400 text-zinc-400" : "border-zinc-300 hover:border-pm-deep dark:border-zinc-700"}`}
                >
                  {g.n}
                </button>
              </li>
            ))}
          </ol>

          <article aria-live="polite" className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center gap-2">
              <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-pm-deep font-mono text-lg font-bold text-white">{s.n}</span>
              <span className={`rounded-full border px-2 py-0.5 font-mono text-[11px] uppercase ${STATUS_STYLE[s.status]}`}>{STEP_STATUS_LABEL[s.status]}</span>
            </div>
            <h3 className="mt-3 text-2xl font-semibold">{s.title}</h3>
            <p className="mt-2 text-lg text-zinc-700 dark:text-zinc-300">{s.body}</p>
            {s.statusNote && <p className="mt-3 rounded-xl border-l-4 border-pm-gold bg-amber-50/70 p-3 text-sm text-zinc-800 dark:bg-amber-950/20 dark:text-zinc-200">{s.statusNote}</p>}
            {s.terms.length > 0 && (
              <dl className="mt-4 space-y-2 text-sm">
                {s.terms.map((t) => (
                  <div key={t} className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950">
                    <dt className="font-semibold">{TERM_LABEL[t]}</dt>
                    <dd className="mt-0.5 text-zinc-600 dark:text-zinc-400">{GLOSSARY[t]}</dd>
                  </div>
                ))}
              </dl>
            )}
            {s.anchor && s.status !== "no-implementado" && (
              <button type="button" onClick={goToSection} className={`${BTN} mt-4 border border-pm-deep text-pm-deep hover:bg-pm-deep/5 dark:border-pm-accent dark:text-pm-accent`}>Ir a esta sección de la página</button>
            )}
          </article>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => onStep(previousStep(step))} disabled={step === 0} className={`${BTN} border border-zinc-300 disabled:opacity-40 dark:border-zinc-700`}>Anterior</button>
            {isLastStep(step) ? (
              <button type="button" onClick={onClose} className={`${BTN} bg-pm-deep text-white dark:bg-pm-accent dark:text-pm-ink`}>Terminar guía</button>
            ) : (
              <button type="button" onClick={() => onStep(nextStep(step))} className={`${BTN} bg-pm-deep text-white dark:bg-pm-accent dark:text-pm-ink`}>Siguiente</button>
            )}
            <button type="button" onClick={() => onStep(0)} className={`${BTN} text-zinc-600 underline-offset-4 hover:underline dark:text-zinc-300`}>Volver al inicio</button>
            <button type="button" onClick={onClose} className={`${BTN} ml-auto text-zinc-600 underline-offset-4 hover:underline dark:text-zinc-300`}>Saltar guía</button>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl bg-pm-deep p-4 text-pm-paper">
            <p className="font-mono text-[11px] uppercase tracking-wider text-pm-gold">Ejemplo precargado · simulación</p>
            <p className="mt-2 font-semibold">{DEMO_CASE.company}</p>
            <p className="mt-1 text-sm text-pm-paper/85">Pago a proveedor en China de CNY {DEMO_CASE.amount.toLocaleString("es-MX")} a {DEMO_CASE.dueDays} días. Presupuesto {DEMO_CASE.budgetRate} MXN/CNY.</p>
            <p className="mt-2 text-xs text-pm-paper/70">Empresa ficticia. No necesitas registrarte para explorarlo.</p>
            <button type="button" onClick={onOpenPhone} className={`${BTN} mt-3 w-full bg-pm-accent text-pm-ink`}>Abrir el ejemplo en el teléfono</button>
          </div>
          <details className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <summary className="cursor-pointer font-semibold">Glosario completo</summary>
            <dl className="mt-3 space-y-3 text-sm">
              {(Object.keys(TERM_LABEL) as GuideTerm[]).map((t) => (
                <div key={t}>
                  <dt className="font-semibold">{TERM_LABEL[t]}</dt>
                  <dd className="text-zinc-600 dark:text-zinc-400">{GLOSSARY[t]}</dd>
                </div>
              ))}
              <div>
                <dt className="font-semibold">Prima de seguro vs. prima de opción</dt>
                <dd className="text-zinc-600 dark:text-zinc-400">{GLOSSARY.premiumInsurance}</dd>
              </div>
            </dl>
          </details>
          <p className="text-xs text-zinc-500">Tu avance en la guía se conserva mientras esta página siga abierta. No se guarda en tu equipo ni se envía a ningún servidor.</p>
        </aside>
      </div>
    </Modal>
  );
}
