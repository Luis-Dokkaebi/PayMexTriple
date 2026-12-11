"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { checkQuotes, MACRO_ALERT_EVIDENCE, type QuoteCheck } from "@/lib/counterparty";
import { ALERT_VOL, CVA_THRESHOLD_BPS, macroCycle, MODEL_VOL, NOTIONAL_MXN, type TreasuryCycle } from "@/lib/treasuryEvolution";
import { FX_AGENTS } from "./AgentFlow";
import { fmtMXN } from "@/shared/lib/format";
import { Tag } from "@/shared/components/Tag";
import { EvolutionTrace } from "@/shared/components/EvolutionTrace";
import { SemanticCard, type SemanticState } from "@/shared/components/SemanticCard";
import type { BacktestResult } from "@/shared/lib/backtest";

const CX = 300;
const CY = 200;
const R = 150;
const YEARS = 60 / 365;
const POLICY_V1 = "v1.0";

/** Evidencia no estructurada que abrió las aristas (demostrativa, sin nombres reales). */
const SEMANTIC: SemanticState = {
  signal: "Noticia de aranceles + nota de calificadora sobre un banco regional (tipo) + factura #EX-2026-89 a 60 días en USD.",
  hypothesis: "Régimen de volatilidad alta: el VaR calibrado al 12 % subestima la cola de la factura.",
  action: "FX-04 recalibra σ, FX-06 repondera la mezcla mínima-CVaR y FX-08 bloquea contrapartes con CVA > 1 pb.",
  evidence: "Cláusula de pago a 60 días en USD de la factura #EX-2026-89; titular de política arancelaria; nota de perspectiva negativa de una calificadora (tipo).",
  confidence: 0.8,
};

const BASE: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [0, 3], [0, 6], [0, 9]];
const ALERT: { edge: [number, number]; text: string }[] = [
  { edge: [5, 4], text: "FX-05 · Evento macro extremo: inyecta actualización bayesiana a FX-04 (volatilidad 12 % → 20 %)." },
  { edge: [5, 6], text: "FX-05 → FX-06: re-simular forward, opción y collar con la nueva distribución, sin reiniciar el flujo." },
  { edge: [4, 8], text: "FX-04 → FX-08: factura a 60 días en régimen volátil; verificar margen y liquidez de contrapartes antes de cotizar." },
  { edge: [4, 6], text: "FX-04 → FX-06: escenarios de estrés actualizados." },
  { edge: [8, 7], text: "FX-08 → FX-07: PD posterior y CVA recalculados; cotizaciones sobre el umbral quedan bloqueadas." },
];

function node(i: number) {
  const a = (i / FX_AGENTS.length) * Math.PI * 2 - Math.PI / 2;
  return { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a) };
}

export function AgentNetwork() {
  const [step, setStep] = useState(-1);
  const [version, setVersion] = useState(POLICY_V1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function alert() {
    timers.current.forEach(clearTimeout);
    setStep(-1);
    timers.current = ALERT.map((_, i) => setTimeout(() => setStep(i), 300 + i * 700));
  }
  function reset() {
    timers.current.forEach(clearTimeout);
    setStep(-1);
    setVersion(POLICY_V1);
  }

  const alerted = step >= ALERT.length - 1;
  const quotes = useMemo(
    () => checkQuotes(NOTIONAL_MXN, alerted ? ALERT_VOL : MODEL_VOL, YEARS, CVA_THRESHOLD_BPS, alerted ? MACRO_ALERT_EVIDENCE : {}),
    [alerted],
  );
  const cycle = useMemo(() => (alerted && version === POLICY_V1 ? macroCycle(POLICY_V1) : null), [alerted, version]);
  const approve = () => cycle?.allPass && setVersion(cycle.to);
  const open = ALERT.slice(0, step + 1);
  const hot = new Set(open.flatMap((o) => o.edge));

  return (
    <div className="space-y-6">
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div>
        <svg viewBox="0 0 600 400" className="h-auto w-full" role="img" aria-labelledby="net-t">
          <title id="net-t">{`Red dinámica de agentes FX-00 a FX-10. Aristas abiertas por alerta: ${open.length}.`}</title>
          <defs>
            <marker id="nh" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#2563EB" /></marker>
          </defs>
          {BASE.map(([a, b]) => {
            const p = node(a);
            const q = node(b);
            return <line key={`b${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="currentColor" strokeOpacity={0.18} />;
          })}
          {open.map(({ edge: [a, b] }) => {
            const p = node(a);
            const q = node(b);
            const mx = (p.x + q.x) / 2 + (CX - (p.x + q.x) / 2) * 0.5;
            const my = (p.y + q.y) / 2 + (CY - (p.y + q.y) / 2) * 0.5;
            return <path key={`h${a}-${b}`} d={`M${p.x},${p.y} Q${mx},${my} ${q.x},${q.y}`} fill="none" stroke="#2563EB" strokeWidth={3} className="anim-dash" markerEnd="url(#nh)" />;
          })}
          {FX_AGENTS.map((a, i) => {
            const p = node(i);
            return (
              <g key={a.id}>
                <title>{`${a.id}: ${a.fn}`}</title>
                <circle cx={p.x} cy={p.y} r={24} fill={hot.has(i) ? "#2563EB" : "var(--color-pm-paper)"} stroke={i === 0 ? "#059669" : "#2563EB"} strokeWidth={2} className={hot.has(i) ? "anim-pulse" : ""} />
                <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={hot.has(i) ? "#fff" : "#0F172A"} className="font-mono">{a.id}</text>
              </g>
            );
          })}
          <text x={CX} y={CY + 4} textAnchor="middle" fontSize={11} fill="currentColor" opacity={0.6}>StateGraph · memoria compartida</text>
        </svg>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={alert} className="rounded-xl bg-cobalt px-4 py-2 font-semibold text-white hover:brightness-110">Simular alerta macro / volatilidad</button>
          <button type="button" onClick={reset} className="rounded-xl border border-zinc-400 px-4 py-2 text-sm">Restablecer</button>
        </div>
      </div>
      <div className="space-y-4">
        <div className="min-h-40 rounded-2xl bg-pm-deep p-4 font-mono text-xs text-sky-200" role="log" aria-live="polite" aria-label="Bitácora de la red">
          {step < 0 ? <p className="text-slate-400">Flujo normal: FX-00 coordina; cada agente lee y calcula dentro de sus permisos.</p> : open.map((o) => <p key={o.text} className="mt-1">› {o.text}</p>)}
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">FX-07/08 · Mesa de contrapartes</p>
            <Tag kind="Demostrativo" />
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {quotes.map((q) => (
              <li key={q.counterparty.id} className={`flex flex-wrap items-center justify-between gap-x-2 rounded-lg border px-3 py-2 ${q.blocked ? "border-red-400" : "border-zinc-200 dark:border-zinc-800"}`}>
                <span>
                  {q.counterparty.type}
                  <span className="block font-mono text-xs text-zinc-500">PD {(q.pd * 100).toFixed(2)} % · CVA {fmtMXN(q.cvaMxn)} ({q.cvaBps.toFixed(2)} pb)</span>
                </span>
                <span className={`text-xs font-semibold ${q.blocked ? "text-red-600" : "text-emerald-600"}`}>{q.blocked ? "Bloqueada" : "Habilitada"}</span>
                {alerted && <span className="basis-full text-xs text-zinc-600 dark:text-zinc-400">{whyLine(q)}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-zinc-500">Umbral de gobernanza: CVA ≤ {CVA_THRESHOLD_BPS} pb del nocional. Tipos de contraparte, sin acuerdos firmados.</p>
        </div>
      </div>
    </div>
    {alerted && (
      <div className="grid gap-4 lg:grid-cols-2">
        <SemanticCard state={SEMANTIC} title="Por qué cambió la red: estado semántico de la alerta" />
        {cycle ? <BacktestTable cycle={cycle} /> : <p className="rounded-2xl border border-emerald-500/50 p-4 text-sm">Política {version} activa: modelo recalibrado a σ {Math.round(ALERT_VOL * 100)} %, mezcla reponderada y contrapartes filtradas. Reversible a {POLICY_V1}.</p>}
      </div>
    )}
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-violet-600 px-2 py-0.5 font-mono text-xs text-white">Política activa {version}</span>
        <Tag kind="Modelo Kiilonova" />
        <Tag kind="Escenario simulado" />
      </div>
      <EvolutionTrace cycle={cycle} idle={version === POLICY_V1 ? "Sin desviaciones. Pulsa «Simular alerta macro» para ver el ciclo recursivo: backtest, mutación, invariantes y nueva política." : `Política ${version} activa. Sin nuevas desviaciones.`} />
      {cycle?.allPass && (
        <button type="button" onClick={approve} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500">
          Aprobar y activar {cycle.to} (persona)
        </button>
      )}
    </div>
    </div>
  );
}

function whyLine(q: QuoteCheck): string {
  const e = MACRO_ALERT_EVIDENCE[q.counterparty.id];
  const pd = `${(q.pd * 100).toFixed(2)} %`;
  const signals = e ? `${e.stress} señales de estrés en ${e.observations} observaciones` : "sin evidencia nueva";
  return q.blocked
    ? `Bloqueada por FX-08: PD posterior ${pd} (${signals}) lleva el CVA a ${q.cvaBps.toFixed(2)} pb > ${CVA_THRESHOLD_BPS} pb.`
    : `Habilitada: PD posterior ${pd} (${signals}); CVA ${q.cvaBps.toFixed(2)} pb ≤ ${CVA_THRESHOLD_BPS} pb.`;
}

function BacktestRow({ label, r }: { label: string; r: BacktestResult }) {
  const pass = !r.kupiec.reject && !r.z2Reject;
  return (
    <tr className="border-t border-zinc-200 dark:border-zinc-800">
      <th scope="row" className="py-1 pr-2 text-left font-normal">{label}</th>
      <td className="font-mono">{r.kupiec.exceptions} / {r.kupiec.expected.toFixed(1)}</td>
      <td className="font-mono">{r.kupiec.lr.toFixed(2)}</td>
      <td className="font-mono">{r.z2.toFixed(2)}</td>
      <td className={`font-semibold ${pass ? "text-emerald-600" : "text-red-600"}`}>{pass ? "Pasa" : "Rechaza"}</td>
    </tr>
  );
}

/** FX-03: backtesting fuera de muestra del VaR/ES 95 % antes y después de recalibrar. */
function BacktestTable({ cycle }: { cycle: TreasuryCycle }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-xs dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">FX-03 · Backtesting Kupiec + Acerbi-Szekely</p>
        <Tag kind="Escenario simulado" />
      </div>
      <table className="mt-2 w-full text-left">
        <caption className="sr-only">Backtesting del VaR y ES al 95 % en 250 días simulados</caption>
        <thead className="text-zinc-500">
          <tr><th scope="col">Modelo</th><th scope="col">Excep. / esperadas</th><th scope="col">Kupiec LR</th><th scope="col">Z2</th><th scope="col">Veredicto</th></tr>
        </thead>
        <tbody>
          <BacktestRow label={`σ ${Math.round(MODEL_VOL * 100)} % (vigente)`} r={cycle.backtestBefore} />
          <BacktestRow label={`σ ${Math.round(ALERT_VOL * 100)} % (recalibrado)`} r={cycle.backtestAfter} />
        </tbody>
      </table>
      <p className="mt-2 text-zinc-500">Kupiec rechaza si LR &gt; 3.841 (χ²₁ al 95 %). Acerbi-Szekely rechaza si Z2 &gt; 0.70: el ES subestima la pérdida de cola.</p>
      <p className="mt-1">
        Ponderación CVaR (FX-06): forward {Math.round(cycle.mixBefore.weights.forward * 100)} % → {Math.round(cycle.mixAfter.weights.forward * 100)} %,
        collar {Math.round(cycle.mixBefore.weights.collar * 100)} % → {Math.round(cycle.mixAfter.weights.collar * 100)} %,
        opción {Math.round(cycle.mixBefore.weights.option * 100)} % → {Math.round(cycle.mixAfter.weights.option * 100)} %.
      </p>
    </div>
  );
}
