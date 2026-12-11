"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Math as Formula } from "../Math";
import { INCISOS, openShockEdges, visibleShockLog, type IncisoContent, type IncisoEdge } from "../../lib/onboarding/incisos";
import type { Experience } from "../../lib/onboarding/experience";

const TABS = [
  { id: "resumen", label: "Tesis" },
  { id: "demo", label: "Demo" },
  { id: "agentes", label: "Agentes" },
  { id: "teoremas", label: "Teoremas" },
  { id: "estado", label: "Estado" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const STEP_MS = 900;
const CARD = "rounded-2xl border border-white/10 bg-white/[0.04] p-4";

interface IncisoScreenProps {
  experience: Experience;
  /** Demo interactiva propia de cada link (usa el motor de esa app). */
  demo?: ReactNode;
  /** Cierra el teléfono y lleva a la sección completa en la página. */
  onOpenDesktop: (anchor: string) => void;
}

export function IncisoScreen({ experience, demo, onOpenDesktop }: IncisoScreenProps) {
  const content = INCISOS[experience];
  const [tab, setTab] = useState<TabId>("resumen");
  const baseId = useId();

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = TABS[(i + delta + TABS.length) % TABS.length];
    setTab(next.id);
    document.getElementById(`${baseId}-tab-${next.id}`)?.focus();
  };

  return (
    <div className="space-y-4">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">Inciso {content.code}</p>
        <h3 className="mt-1 text-[22px] font-bold leading-tight text-white">{content.title}</h3>
        <p className="mt-1 text-sm text-zinc-400">{content.tagline}</p>
      </header>

      <div role="tablist" aria-label={`Secciones del Inciso ${content.code}`} onKeyDown={onKeyDown} className="sticky -top-5 z-10 -mx-5 flex gap-1 overflow-x-auto bg-[#0B1120]/95 px-5 py-2 backdrop-blur [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`${baseId}-tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`${baseId}-panel`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`min-h-9 shrink-0 rounded-full px-3 text-[13px] font-semibold transition-colors ${tab === t.id ? "bg-white text-[#070B14]" : "text-zinc-400 hover:bg-white/10 hover:text-zinc-100"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${tab}`} className="space-y-4">
        {tab === "resumen" && <Thesis content={content} />}
        {tab === "demo" && (
          <>
            {demo ?? <p className={CARD}>Demo no disponible en esta vista.</p>}
            <DesktopLink anchor={content.anchors.demo} onOpenDesktop={onOpenDesktop}>Ver la versión completa en escritorio</DesktopLink>
          </>
        )}
        {tab === "agentes" && (
          <>
            <AgentsGraph content={content} />
            <DesktopLink anchor={content.anchors.agents} onOpenDesktop={onOpenDesktop}>Ver el grafo completo en escritorio</DesktopLink>
          </>
        )}
        {tab === "teoremas" && (
          <>
            <Theorems content={content} />
            <DesktopLink anchor={content.anchors.theorems} onOpenDesktop={onOpenDesktop}>Ver el anexo completo en escritorio</DesktopLink>
          </>
        )}
        {tab === "estado" && <Status content={content} />}
      </div>
    </div>
  );
}

function DesktopLink({ anchor, onOpenDesktop, children }: { anchor: string; onOpenDesktop: (a: string) => void; children: ReactNode }) {
  return (
    <button type="button" onClick={() => onOpenDesktop(anchor)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-white/15 text-sm font-semibold text-zinc-200 hover:bg-white/5">
      {children} <span aria-hidden>↗</span>
    </button>
  );
}

function Thesis({ content }: { content: IncisoContent }) {
  return (
    <>
      <section className={CARD}>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Tesis</h4>
        <p className="mt-2 text-[15px] leading-relaxed text-zinc-100">{content.thesis}</p>
      </section>
      <section>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Hipótesis de trabajo</h4>
        <ol className="mt-2 space-y-2">
          {content.hypotheses.map((h, i) => (
            <li key={h} className="flex gap-3 rounded-2xl border border-white/10 p-3 text-sm leading-relaxed text-zinc-200">
              <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-400/15 text-xs font-bold text-sky-200">{String.fromCharCode(97 + i)}</span>
              {h}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

/** Posición de cada nodo en un círculo (coordenadas del viewBox 0–100). */
function layout(ids: readonly string[]): Record<string, { x: number; y: number }> {
  const r = 36;
  return Object.fromEntries(
    ids.map((id, i) => {
      const a = (i / ids.length) * 2 * globalThis.Math.PI - globalThis.Math.PI / 2;
      return [id, { x: 50 + r * globalThis.Math.cos(a), y: 50 + r * globalThis.Math.sin(a) }];
    }),
  );
}

const edgeKey = ([f, t]: IncisoEdge) => `${f}→${t}`;

function AgentsGraph({ content }: { content: IncisoContent }) {
  const [step, setStep] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const total = content.shock.log.length;
  const running = step > 0 && step < total;

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  const start = () => {
    stop();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setStep(total);
      return;
    }
    setStep(1);
    timer.current = setInterval(() => {
      setStep((s) => {
        if (s + 1 >= total) stop();
        return globalThis.Math.min(s + 1, total);
      });
    }, STEP_MS);
  };
  const reset = () => {
    stop();
    setStep(0);
  };

  const pos = layout(content.agents.map((a) => a.id));
  const opened = openShockEdges(content, step);
  const openedKeys = new Set(opened.map(edgeKey));
  const hot = new Set(opened.flat());
  const log = visibleShockLog(content, step);

  return (
    <>
      <figure className={`${CARD} p-3`}>
        <svg viewBox="0 0 100 100" role="img" aria-label={`Grafo de agentes del Inciso ${content.code}. Aristas dinámicas abiertas: ${opened.length}.`} className="mx-auto block h-auto w-full max-w-[300px]">
          <defs>
            <marker id={`inciso-arrow-${content.code}`} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto">
              <path d="M0 0L6 3L0 6z" fill="#FBBF24" />
            </marker>
          </defs>
          {content.baseEdges.map((e) => {
            const a = pos[e[0]];
            const b = pos[e[1]];
            return <line key={edgeKey(e)} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgba(255,255,255,.18)" strokeWidth=".6" />;
          })}
          {content.shock.edges
            .filter((e) => openedKeys.has(edgeKey(e)))
            .map((e) => {
              const a = pos[e[0]];
              const b = pos[e[1]];
              const k = 0.8; // termina antes del nodo destino para que se vea la flecha
              return <line key={edgeKey(e)} x1={a.x} y1={a.y} x2={a.x + (b.x - a.x) * k} y2={a.y + (b.y - a.y) * k} stroke="#FBBF24" strokeWidth="1" strokeDasharray="2.5 1.5" markerEnd={`url(#inciso-arrow-${content.code})`} />;
            })}
          {content.agents.map((a) => {
            const p = pos[a.id];
            const isHot = hot.has(a.id);
            return (
              <g key={a.id}>
                <circle cx={p.x} cy={p.y} r="7.5" fill={isHot ? "#FBBF24" : "#13203A"} stroke={isHot ? "#FDE68A" : "rgba(125,211,252,.55)"} strokeWidth=".7" />
                <text x={p.x} y={p.y + 1.4} textAnchor="middle" fontSize="4" fontWeight="700" fill={isHot ? "#070B14" : "#E0F2FE"} fontFamily="ui-sans-serif, system-ui">
                  {a.id.replace("FX-", "")}
                </text>
              </g>
            );
          })}
        </svg>
        <figcaption className="mt-2 text-center text-xs text-zinc-400">
          Gris: flujo base · <span className="text-amber-300">ámbar punteado: aristas abiertas al vuelo</span>
        </figcaption>
      </figure>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button type="button" onClick={start} disabled={running} className="min-h-12 rounded-2xl bg-amber-400 px-4 text-sm font-bold leading-tight text-[#070B14] hover:bg-amber-300 disabled:opacity-60">
          {running ? "Simulando…" : content.shock.label}
        </button>
        <button type="button" onClick={reset} disabled={step === 0} className="min-h-12 rounded-2xl border border-white/15 px-4 text-sm font-semibold text-zinc-200 hover:bg-white/5 disabled:opacity-40">
          Reiniciar
        </button>
      </div>

      <section aria-label="Registro de agentes" className={CARD}>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Registro en vivo</h4>
        {log.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-400">Pulsa el botón para ver cómo los agentes abren conexiones directas en lugar de seguir un flujo fijo.</p>
        ) : (
          <ol aria-live="polite" className="mt-2 space-y-2">
            {log.map((line, i) => (
              <li key={line} className="anim-fade-up flex gap-2 text-sm leading-relaxed text-zinc-200">
                <span aria-hidden className="mt-0.5 font-mono text-[11px] text-amber-300">{String(i + 1).padStart(2, "0")}</span>
                {line}
              </li>
            ))}
          </ol>
        )}
      </section>

      <ul className="space-y-2">
        {content.agents.map((a) => (
          <li key={a.id} className={`rounded-2xl border p-3 text-sm transition-colors ${hot.has(a.id) ? "border-amber-400/60 bg-amber-400/10" : "border-white/10"}`}>
            <p className="font-semibold text-zinc-100">{a.name}</p>
            <p className="mt-0.5 text-zinc-400">{a.role}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

function Theorems({ content }: { content: IncisoContent }) {
  return (
    <>
      <p className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100">
        Formulaciones al estilo Bourbaki presentadas como <strong>hipótesis de trabajo</strong>, no como resultados validados ni garantías.
      </p>
      {content.theorems.map((t) => (
        <article key={t.id} className={CARD}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">Teorema {t.id}</p>
          <h4 className="mt-1 text-base font-bold text-white">{t.name}</h4>
          <p className="mt-2 text-sm leading-relaxed text-zinc-300">{t.plain}</p>
          <details className="group mt-3 rounded-xl bg-black/30 px-3 py-2 text-zinc-100">
            <summary className="cursor-pointer list-none text-xs font-semibold text-zinc-300 [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Ver fórmula ▾</span>
              <span className="hidden group-open:inline">Ocultar fórmula ▴</span>
            </summary>
            <div className="overflow-x-auto text-[13px]">
              <Formula tex={t.tex} block />
            </div>
          </details>
        </article>
      ))}
    </>
  );
}

function Status({ content }: { content: IncisoContent }) {
  const groups = [
    { title: "Implementado", items: content.status.implemented, tone: "text-emerald-300", dot: "bg-emerald-400" },
    { title: "Simulado (datos de ejemplo)", items: content.status.simulated, tone: "text-amber-300", dot: "bg-amber-400" },
    { title: "Pendiente / no implementado", items: content.status.pending, tone: "text-zinc-300", dot: "bg-zinc-500" },
  ];
  return (
    <>
      {groups.map((g) => (
        <section key={g.title} className={CARD}>
          <h4 className={`text-sm font-bold ${g.tone}`}>{g.title}</h4>
          <ul className="mt-2 space-y-1.5">
            {g.items.map((it) => (
              <li key={it} className="flex gap-2 text-sm text-zinc-200">
                <span aria-hidden className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${g.dot}`} />
                {it}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-xs leading-relaxed text-zinc-400">Pay Mex no es banco, aseguradora, casa de bolsa ni intermediario autorizado. Ningún agente mueve dinero ni contrata derivados en esta demo.</p>
    </>
  );
}
