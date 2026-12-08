"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { checkQuotes, MACRO_ALERT_EVIDENCE } from "@/lib/counterparty";
import { FX_AGENTS } from "./AgentFlow";
import { fmtMXN } from "@/shared/lib/format";
import { Tag } from "@/shared/components/Tag";

const CX = 300;
const CY = 200;
const R = 150;
const NOTIONAL_MXN = 250_000 * 19;
const YEARS = 60 / 365;
const CVA_THRESHOLD_BPS = 1;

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
  }

  const alerted = step >= ALERT.length - 1;
  const quotes = useMemo(
    () => checkQuotes(NOTIONAL_MXN, alerted ? 0.2 : 0.12, YEARS, CVA_THRESHOLD_BPS, alerted ? MACRO_ALERT_EVIDENCE : {}),
    [alerted],
  );
  const open = ALERT.slice(0, step + 1);
  const hot = new Set(open.flatMap((o) => o.edge));

  return (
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
              <li key={q.counterparty.id} className={`flex items-center justify-between rounded-lg border px-3 py-2 ${q.blocked ? "border-red-400" : "border-zinc-200 dark:border-zinc-800"}`}>
                <span>
                  {q.counterparty.type}
                  <span className="block font-mono text-xs text-zinc-500">PD {(q.pd * 100).toFixed(2)} % · CVA {fmtMXN(q.cvaMxn)} ({q.cvaBps.toFixed(2)} pb)</span>
                </span>
                <span className={`text-xs font-semibold ${q.blocked ? "text-red-600" : "text-emerald-600"}`}>{q.blocked ? "Bloqueada" : "Habilitada"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-zinc-500">Umbral de gobernanza: CVA ≤ {CVA_THRESHOLD_BPS} pb del nocional. Tipos de contraparte, sin acuerdos firmados.</p>
        </div>
      </div>
    </div>
  );
}
