"use client";

import { useEffect, useMemo, useReducer, useRef, type ComponentType } from "react";
import { SIM_LABEL } from "../../lib/fxcenter/case";
import { analyzeOperation } from "../../lib/fxcenter/engine";
import { indicativePremium } from "../../lib/fxcenter/premium";
import { buildClientSummary } from "../../lib/fxcenter/report";
import type { ExperienceProfile } from "../../lib/onboarding/experience";
import { INITIAL_PHONE_STATE, PHONE_SCREENS, phoneReducer, toOperationInput, type PhoneScreen } from "../../lib/onboarding/phone";
import { downloadText } from "../fx/useFxCenter";
import { AlternativesScreen, ExposureScreen, HomeScreen, OperationScreen, ScenariosScreen, SummaryScreen, TrackingScreen, type ScreenProps } from "./PhoneScreens";
import { useDialog } from "./useDialog";

const SCREENS: Record<PhoneScreen, ComponentType<ScreenProps>> = {
  inicio: HomeScreen,
  operacion: OperationScreen,
  exposicion: ExposureScreen,
  escenarios: ScenariosScreen,
  alternativas: AlternativesScreen,
  resumen: SummaryScreen,
  seguimiento: TrackingScreen,
};

/** Qué explica el panel lateral en cada pantalla del teléfono. */
const FLOW_NOTES: Record<PhoneScreen, string> = {
  inicio: "El cliente ve qué hará y que es una demostración.",
  operacion: "Elige importar o exportar, moneda, monto, fecha y, si lo conoce, su presupuesto. El ejemplo viene precargado y se puede editar.",
  exposicion: "Pay Mex convierte la operación a pesos con un tipo de referencia que muestra fuente y fecha.",
  escenarios: "Favorable, central y adverso: rangos bajo supuestos explícitos, no pronósticos.",
  alternativas: "No cubrir, cobertura natural, forward, opción, futuro y swap, con costo, garantía y riesgo residual. Las que no aplican lo dicen.",
  resumen: "El cliente genera un reporte o pide revisión humana, con confirmación explícita. Nada se envía en esta demo.",
  seguimiento: "Estados honestos: lo que no existe (cotización, confirmación, conciliación) aparece como no disponible.",
};

interface PhoneAppModalProps {
  open: boolean;
  onClose: () => void;
  profile: ExperienceProfile;
}

/** Teléfono grande e interactivo dentro de la página. En móvil real ocupa toda la pantalla sin marco. */
export function PhoneAppModal({ open, onClose, profile }: PhoneAppModalProps) {
  const [state, dispatch] = useReducer(phoneReducer, INITIAL_PHONE_STATE);
  const dialogRef = useDialog<HTMLDivElement>(open, onClose);
  const scrollRef = useRef<HTMLDivElement>(null);

  const computed = useMemo(() => {
    try {
      const input = toOperationInput(state.applied);
      const analysis = analyzeOperation(input);
      const premium = indicativePremium({ market: input.market, currency: input.currency, side: input.side, amount: input.amount, dueDays: input.dueDays });
      return { analysis, premium, error: null };
    } catch (e: unknown) {
      return { analysis: null, premium: null, error: e instanceof Error ? e.message : "No se pudo calcular la operación." };
    }
  }, [state.applied]);

  // Cada pantalla nueva empieza arriba, como en una app real.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [state.screen]);

  if (!open) return null;

  const current = PHONE_SCREENS.findIndex((s) => s.id === state.screen);
  const Screen = SCREENS[state.screen];
  const backToDesktop = () => {
    onClose();
    // Tras cerrar, lleva al usuario a la sección equivalente de la vista de escritorio.
    requestAnimationFrame(() => document.querySelector(profile.anchors.operation)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const downloadReport = () => {
    if (computed.analysis && computed.premium) downloadText("reporte-paymex-demo.md", buildClientSummary(computed.analysis, computed.premium));
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#03060C]/95 backdrop-blur-md" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="phone-app-title" tabIndex={-1} className="anim-fade-up flex h-full flex-col text-zinc-100 outline-none">
        <header className="flex flex-wrap items-center gap-1.5 border-b border-white/10 bg-[#070B14] px-3 py-2 sm:gap-2 sm:px-6">
          {/* En móvil el título solo se anuncia: el espacio vertical es para la app. */}
          <h2 id="phone-app-title" className="sr-only sm:not-sr-only sm:mr-auto sm:text-base sm:font-semibold">
            {profile.product} · <span className="text-zinc-400">vista de teléfono</span>
          </h2>
          <span className="mr-auto rounded-full bg-amber-400 px-2.5 py-1 font-mono text-[11px] font-bold text-[#070B14] sm:mr-0">Vista de demostración</span>
          <button type="button" onClick={() => dispatch({ type: "reset" })} className="min-h-9 rounded-full border border-white/20 px-3 text-xs font-semibold hover:bg-white/10 sm:min-h-10 sm:text-sm">Reiniciar demo</button>
          <button type="button" onClick={backToDesktop} className="min-h-9 rounded-full border border-white/20 px-3 text-xs font-semibold hover:bg-white/10 sm:min-h-10 sm:text-sm">Volver a escritorio</button>
          <button type="button" onClick={onClose} aria-label="Cerrar vista de teléfono" className="grid h-9 w-9 place-items-center rounded-full border border-white/20 text-lg hover:bg-white/10 sm:h-10 sm:w-10">✕</button>
        </header>

        <div className="flex min-h-0 flex-1 justify-center gap-10 overflow-hidden lg:items-center lg:overflow-y-auto lg:px-8 lg:py-6">
          {/* Teléfono: con marco en escritorio, pantalla completa en móvil. */}
          <div className="flex h-full w-full min-w-0 flex-col lg:h-[min(880px,calc(100dvh-120px))] lg:w-[440px] lg:shrink-0 lg:rounded-[3.2rem] lg:border-[11px] lg:border-zinc-800 lg:bg-zinc-900 lg:p-1.5 lg:shadow-[0_40px_120px_-30px_rgba(56,189,248,0.35)] lg:ring-1 lg:ring-white/10">
            <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#0B1120] lg:rounded-[2.6rem]">
              <div aria-hidden className="hidden items-center justify-between px-8 pb-1 pt-3 font-mono text-[11px] text-zinc-400 lg:flex">
                <span>09:00</span>
                <span className="h-6 w-24 rounded-full bg-black" />
                <span>5G · 82 %</span>
              </div>
              <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-2">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <span aria-hidden className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-400 font-mono text-[11px] font-bold text-[#070B14]">PM</span>
                  Pay Mex
                </p>
                <p className="rounded-full border border-amber-400/60 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">DEMO · SIMULACIÓN</p>
              </div>
              <nav aria-label="Pantallas de la app" className="border-b border-white/10 px-2 pb-2">
                <ol className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
                  {PHONE_SCREENS.map((s, i) => (
                    <li key={s.id} className="shrink-0">
                      <button type="button" aria-current={s.id === state.screen ? "page" : undefined} onClick={() => dispatch({ type: "go", screen: s.id })} className={`min-h-10 rounded-full px-3 text-xs font-medium ${s.id === state.screen ? "bg-sky-400 text-[#070B14]" : i < current ? "bg-sky-400/15 text-sky-200" : "text-zinc-400 hover:bg-white/5"}`}>
                        {s.label}
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
              <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
                {computed.error && <p role="alert" className="mb-3 rounded-xl border border-red-400/60 p-3 text-sm text-red-200">{computed.error}</p>}
                {computed.analysis && computed.premium && (
                  <Screen state={state} dispatch={dispatch} analysis={computed.analysis} premium={computed.premium} profile={profile} onDownloadReport={downloadReport} />
                )}
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/10 px-4 py-2">
                <button type="button" onClick={() => dispatch({ type: "back" })} disabled={current === 0} className="min-h-11 rounded-full px-4 text-sm font-semibold text-zinc-200 hover:bg-white/5 disabled:opacity-30">← Atrás</button>
                <p className="font-mono text-[11px] text-zinc-500">{current + 1} / {PHONE_SCREENS.length}</p>
                <button type="button" onClick={() => dispatch({ type: "next" })} disabled={current === PHONE_SCREENS.length - 1} className="min-h-11 rounded-full px-4 text-sm font-semibold text-zinc-200 hover:bg-white/5 disabled:opacity-30">Siguiente →</button>
              </div>
            </div>
          </div>

          {/* Explicación del flujo: solo en escritorio, para no duplicar en el teléfono real. */}
          <aside aria-label="Cómo funciona este flujo" className="hidden max-w-md lg:block">
            <p className="font-mono text-xs uppercase tracking-wider text-sky-300">{profile.audience}</p>
            <p className="mt-2 text-2xl font-bold leading-snug">{profile.goal}</p>
            <ol className="mt-6 space-y-2">
              {PHONE_SCREENS.map((s, i) => (
                <li key={s.id} className={`rounded-2xl border p-3 transition-colors ${s.id === state.screen ? "border-sky-400/70 bg-sky-400/10" : "border-white/10"}`}>
                  <p className="text-sm font-semibold">
                    <span className="mr-2 font-mono text-xs text-zinc-500">{String(i + 1).padStart(2, "0")}</span>
                    {s.label}
                  </p>
                  {s.id === state.screen && <p className="mt-1 text-sm text-zinc-300">{FLOW_NOTES[s.id]}</p>}
                </li>
              ))}
            </ol>
            <p className="mt-6 rounded-xl border border-white/10 p-3 text-xs leading-relaxed text-zinc-400">
              Esta vista no es una aplicación instalada ni está conectada a bancos o contrapartes. Calcula en tu navegador; no guarda ni envía datos. {SIM_LABEL}.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
