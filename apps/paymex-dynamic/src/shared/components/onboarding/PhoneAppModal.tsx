"use client";

import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { BRAND_NAME, BrandMark, BrandWordmark } from "../Brand";
import { SIM_LABEL } from "../../lib/fxcenter/case";
import { analyzeOperation } from "../../lib/fxcenter/engine";
import { indicativePremium } from "../../lib/fxcenter/premium";
import { buildClientSummary } from "../../lib/fxcenter/report";
import type { ExperienceProfile } from "../../lib/onboarding/experience";
import { INITIAL_PHONE_STATE, PHONE_SCREENS, phoneReducer, toOperationInput, type PhoneScreen } from "../../lib/onboarding/phone";
import { downloadText } from "../fx/useFxCenter";
import { AlternativesScreen, ExposureScreen, HomeScreen, OperationScreen, ScenariosScreen, SummaryScreen, TrackingScreen, type ScreenProps } from "./PhoneScreens";
import { IncisoScreen } from "./IncisoScreen";
import { useDialog } from "./useDialog";

const SCREENS: Record<Exclude<PhoneScreen, "inciso">, ComponentType<ScreenProps>> = {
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
  inciso: "El documento del Inciso de este link en formato de app: tesis, demo interactiva, agentes con aristas dinámicas, teoremas y estado de lo implementado.",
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
  /** Demo interactiva del Inciso de este link (la pone cada app con su propio motor). */
  incisoDemo?: ReactNode;
}

/** Tamaño lógico del teléfono con marco (proporción de teléfono real, ~1:1.95). */
const DEVICE_W = 420;
const DEVICE_H = 820;
/** Escala mínima: por debajo, el texto sería ilegible; mejor permitir desplazamiento. */
const MIN_SCALE = 0.78;
const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * En escritorio el teléfono se dibuja a tamaño lógico fijo y se escala (zoom) para caber en el alto
 * disponible, en lugar de achatarse. En móvil no hay marco: ocupa toda la pantalla.
 */
function useDeviceFit(open: boolean) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<CSSProperties | undefined>(undefined);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!open || !stage) return;
    const mq = window.matchMedia(DESKTOP_QUERY);
    const measure = () => {
      if (!mq.matches) return setFit(undefined);
      const cs = getComputedStyle(stage);
      const avail = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const scale = Math.min(1, Math.max(MIN_SCALE, avail / DEVICE_H));
      const height = Math.round(Math.min(DEVICE_H, avail / scale));
      setFit({ zoom: scale, width: DEVICE_W, height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    mq.addEventListener("change", measure);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", measure);
    };
  }, [open]);
  return { stageRef, fit };
}

/** Teléfono grande e interactivo dentro de la página. En móvil real ocupa toda la pantalla sin marco. */
export function PhoneAppModal({ open, onClose, profile, incisoDemo }: PhoneAppModalProps) {
  const [state, dispatch] = useReducer(phoneReducer, INITIAL_PHONE_STATE);
  const dialogRef = useDialog<HTMLDivElement>(open, onClose);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { stageRef, fit } = useDeviceFit(open);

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
  const screenLabel = (id: PhoneScreen, label: string) => (id === "inciso" ? `Inciso ${profile.id}` : label);
  const openDesktop = (anchor: string) => {
    onClose();
    // Tras cerrar, lleva al usuario a la sección equivalente de la vista de escritorio.
    requestAnimationFrame(() => document.querySelector(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const backToDesktop = () => openDesktop(profile.anchors.operation);
  const downloadReport = () => {
    if (computed.analysis && computed.premium) downloadText("reporte-paymex-demo.md", buildClientSummary(computed.analysis, computed.premium));
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#03060C] bg-[radial-gradient(900px_620px_at_32%_58%,rgba(56,189,248,0.12),transparent_70%),radial-gradient(700px_500px_at_80%_20%,rgba(99,102,241,0.08),transparent_70%)]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="phone-app-title" tabIndex={-1} className="anim-fade-up flex h-full flex-col text-zinc-100 outline-none">
        <header className="flex items-center gap-2 border-b border-white/10 bg-[#070B14] px-3 py-2 sm:gap-3 sm:px-6 sm:py-3 lg:border-transparent lg:bg-transparent">
          <BrandMark className="h-7 w-auto shrink-0 text-white" />
          <h2 id="phone-app-title" className="min-w-0 truncate text-sm font-semibold sm:text-base">
            {profile.product}
            <span className="sr-only sm:not-sr-only sm:text-zinc-400"> · vista de teléfono</span>
          </h2>
          <span className="hidden shrink-0 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-[#070B14] md:inline">Vista de demostración</span>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <HeaderButton label="Reiniciar demo" short="Reiniciar" icon="↺" onClick={() => dispatch({ type: "reset" })} />
            <HeaderButton label="Volver a escritorio" short="Escritorio" icon="⇱" onClick={backToDesktop} />
            <button type="button" onClick={onClose} aria-label="Cerrar vista de teléfono" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-base hover:bg-white/20">✕</button>
          </div>
        </header>

        <div ref={stageRef} className="flex min-h-0 flex-1 justify-center gap-12 overflow-hidden [scrollbar-color:rgba(255,255,255,.15)_transparent] [scrollbar-width:thin] lg:items-start lg:overflow-y-auto lg:px-8 lg:py-6 lg:[@media(max-height:800px)]:pb-5 lg:[@media(max-height:800px)]:pt-2">
          {/* Teléfono: con marco en escritorio, pantalla completa en móvil. */}
          <div data-phone-frame style={fit} className="relative flex h-full w-full min-w-0 flex-col lg:my-auto lg:h-[min(820px,calc(100dvh-112px))] lg:w-[420px] lg:shrink-0 lg:rounded-[60px] lg:bg-gradient-to-b lg:from-zinc-600 lg:via-zinc-800 lg:to-zinc-700 lg:p-[3px] lg:shadow-[0_50px_120px_-40px_rgba(56,189,248,0.45)]">
            {/* Botones laterales decorativos. */}
            <span aria-hidden className="absolute -left-[3px] top-[120px] hidden h-8 w-[3px] rounded-l bg-zinc-700 lg:block" />
            <span aria-hidden className="absolute -left-[3px] top-[170px] hidden h-14 w-[3px] rounded-l bg-zinc-700 lg:block" />
            <span aria-hidden className="absolute -right-[3px] top-[190px] hidden h-20 w-[3px] rounded-r bg-zinc-700 lg:block" />
            <div className="flex h-full min-h-0 flex-col lg:rounded-[57px] lg:bg-black lg:p-[10px]">
              <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[#0B1120] lg:rounded-[47px]">
                <StatusBar />
                <nav aria-label="Pantallas de la app" className="border-b border-white/10 px-5 pb-2.5 pt-3 lg:pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <BrandWordmark className="h-[14px] w-auto text-white" title={BRAND_NAME} />
                    <p className="rounded-full border border-amber-400/60 bg-amber-400/10 px-2 py-0.5 text-[10.5px] font-semibold text-amber-200">Vista de demostración</p>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                  <ol className="flex flex-1 gap-1">
                    {PHONE_SCREENS.map((s, i) => (
                      <li key={s.id} className="min-w-0 flex-1">
                        <button
                          type="button"
                          aria-label={screenLabel(s.id, s.label)}
                          aria-current={s.id === state.screen ? "page" : undefined}
                          onClick={() => dispatch({ type: "go", screen: s.id })}
                          className="group flex h-6 w-full items-center rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
                        >
                          <span className={`h-1.5 w-full rounded-full transition-colors ${s.id === state.screen ? "bg-sky-400" : i < current ? "bg-sky-400/45" : "bg-white/15 group-hover:bg-white/30"}`} />
                        </button>
                      </li>
                    ))}
                  </ol>
                  <p className="shrink-0 text-xs tabular-nums text-zinc-500" aria-hidden>{current + 1}/{PHONE_SCREENS.length}</p>
                  </div>
                </nav>
                <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-live="polite">
                  {computed.error && <p role="alert" className="mb-3 rounded-xl border border-red-400/60 p-3 text-sm text-red-200">{computed.error}</p>}
                  {state.screen === "inciso" ? (
                    <IncisoScreen experience={profile.id} demo={incisoDemo} onOpenDesktop={openDesktop} />
                  ) : (
                    computed.analysis &&
                    computed.premium &&
                    (() => {
                      const Screen = SCREENS[state.screen];
                      return <Screen state={state} dispatch={dispatch} analysis={computed.analysis} premium={computed.premium} profile={profile} onDownloadReport={downloadReport} />;
                    })()
                  )}
                </div>
                <div className="relative grid grid-cols-[auto_1fr] gap-2 border-t border-white/10 bg-[#0B1120] px-4 pb-3 pt-3 before:pointer-events-none before:absolute before:inset-x-0 before:-top-8 before:h-8 before:bg-gradient-to-t before:from-[#0B1120] lg:pb-2">
                  <button type="button" onClick={() => dispatch({ type: "back" })} disabled={current === 0} className="min-h-12 rounded-2xl bg-white/[0.07] px-4 text-sm font-semibold text-zinc-100 hover:bg-white/[0.12] disabled:opacity-35">← Atrás</button>
                  <button type="button" onClick={() => dispatch({ type: "next" })} disabled={current === PHONE_SCREENS.length - 1} className="min-h-12 rounded-2xl bg-sky-400 px-4 text-sm font-bold text-[#070B14] hover:bg-sky-300 disabled:bg-white/[0.07] disabled:text-zinc-500">
                    Siguiente →
                  </button>
                </div>
                <span aria-hidden className="mx-auto mb-2 hidden h-1 w-32 shrink-0 rounded-full bg-white/50 lg:block" />
              </div>
            </div>
          </div>

          {/* Explicación del flujo: solo en escritorio, para no duplicar en el teléfono real. */}
          <aside aria-label="Cómo funciona este flujo" className="hidden max-w-md lg:my-auto lg:block">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-300">{profile.audience}</p>
            <p className="mt-2 text-2xl font-bold leading-snug [@media(max-height:800px)]:text-xl">{profile.goal}</p>
            <ol className="relative mt-6 space-y-1 border-l border-white/10 pl-5 [@media(max-height:800px)]:mt-4 [@media(max-height:800px)]:space-y-0">
              {PHONE_SCREENS.map((s, i) => {
                const active = s.id === state.screen;
                return (
                  <li key={s.id} className="relative">
                    <span aria-hidden className={`absolute -left-[26px] top-3 h-2.5 w-2.5 rounded-full ring-4 ring-[#03060C] ${active ? "bg-sky-400" : i < current ? "bg-sky-400/50" : "bg-zinc-700"}`} />
                    <div className={`rounded-xl px-3 py-2 transition-colors [@media(max-height:800px)]:py-1.5 ${active ? "bg-sky-400/10" : ""}`}>
                      <p className={`text-sm font-semibold ${active ? "text-white" : "text-zinc-400"}`}>
                        <span className="mr-2 text-xs tabular-nums text-zinc-500">{String(i + 1).padStart(2, "0")}</span>
                        {screenLabel(s.id, s.label)}
                      </p>
                      {active && <p className="mt-1 text-sm leading-relaxed text-zinc-300">{FLOW_NOTES[s.id]}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="mt-6 rounded-xl border border-white/10 p-3 text-xs leading-relaxed text-zinc-400 [@media(max-height:800px)]:mt-4">
              Esta vista no es una aplicación instalada ni está conectada a bancos o contrapartes. Calcula en tu navegador; no guarda ni envía datos. {SIM_LABEL}.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

function HeaderButton({ label, short, icon, onClick }: { label: string; short: string; icon: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 text-sm font-semibold hover:bg-white/20">
      <span aria-hidden className="text-base leading-none">{icon}</span>
      <span aria-hidden className="hidden sm:inline">{short}</span>
    </button>
  );
}

/** Barra de estado decorativa del teléfono (solo con marco, en escritorio). */
function StatusBar() {
  return (
    <div aria-hidden className="relative hidden h-12 shrink-0 items-center justify-between px-8 pt-1 text-[15px] font-semibold text-white lg:flex">
      <span className="tabular-nums">9:41</span>
      <span className="absolute left-1/2 top-2.5 h-[30px] w-[112px] -translate-x-1/2 rounded-full bg-black" />
      <span className="flex items-center gap-1.5">
        <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
        <svg width="15" height="11" viewBox="0 0 15 11" fill="currentColor"><path d="M7.5 2.2c2 0 3.9.8 5.3 2.1l1.1-1.1A9 9 0 0 0 7.5.6 9 9 0 0 0 1.1 3.2l1.1 1.1a7.5 7.5 0 0 1 5.3-2.1Zm0 3.2c1.2 0 2.3.5 3.1 1.2l1.1-1.1a6 6 0 0 0-8.4 0l1.1 1.1c.8-.8 1.9-1.2 3.1-1.2Zm0 3.1c-.5 0-.9.2-1.2.5l1.2 1.4 1.2-1.4c-.3-.3-.7-.5-1.2-.5Z" /></svg>
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x=".5" y=".5" width="22" height="11" rx="3.5" stroke="currentColor" opacity=".45" /><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor" /><rect x="23.5" y="4" width="1.8" height="4" rx=".9" fill="currentColor" opacity=".45" /></svg>
      </span>
    </div>
  );
}
