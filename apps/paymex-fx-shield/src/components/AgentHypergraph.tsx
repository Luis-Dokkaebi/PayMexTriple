"use client";

import { useEffect, useRef, useState } from "react";
import { SemanticCard, type SemanticState } from "@/shared/components/SemanticCard";

const AGENTS = [
  { id: "A1", name: "Ingesta Actuarial", x: 90, y: 70 },
  { id: "A2", name: "Detector HMM · vol. rugosa", x: 330, y: 40 },
  { id: "A3", name: "Sensor geopolítico / caos", x: 570, y: 70 },
  { id: "A4", name: "Estructurador sintético", x: 450, y: 230 },
  { id: "A5", name: "Ciberdefensa activa", x: 190, y: 230 },
] as const;

type AgentId = (typeof AGENTS)[number]["id"];
const BASE_EDGES: [AgentId, AgentId][] = [["A1", "A2"], ["A3", "A2"], ["A2", "A4"], ["A4", "A5"]];
const SHOCK_EDGES: [AgentId, AgentId][] = [["A3", "A4"], ["A1", "A4"], ["A1", "A5"]];

const SCRIPT: { at: number; agent: AgentId; text: string; edge?: number }[] = [
  { at: 0, agent: "A3", text: "Alerta: choque geopolítico. λ_max local 0.62 > λ_c = 0. Régimen forzado a «Caótico»." },
  { at: 500, agent: "A3", text: "Abre arista directa A3 → A4 sin esperar a A2.", edge: 0 },
  { at: 1100, agent: "A1", text: "Exposición alta: USD 1,000,000 a 60 días. Abre arista A1 → A4 para recalcular margen de garantía.", edge: 1 },
  { at: 1700, agent: "A1", text: "Abre arista A1 → A5: sellar bóvedas y validar multifirma antes de cualquier orden.", edge: 2 },
  { at: 2300, agent: "A5", text: "Respaldos verificados (SHA-256). Superficie de ataque rotada. Multifirma: 0 de 2 firmas humanas." },
  { at: 2900, agent: "A4", text: "Re-cobertura propuesta: permuta 50 % · ETF inverso 30 % · commodity 20 %." },
  { at: 3500, agent: "A4", text: "Orden en espera de aprobación humana (2 de 2 firmas). Ningún agente ejecuta solo." },
];

const SEMANTIC: SemanticState[] = [
  {
    signal: "A3 lee una nota de agencia: «cierre de frontera y aranceles de represalia» + salto de volatilidad intradía.",
    hypothesis: "Régimen caótico: λ_max > 0 y H < 0.5. La cobertura estática subestima el golpe.",
    action: "A3 → A4 rebalancea la cobertura; A1 → A5 sella respaldos antes de cualquier orden (multifirma pendiente).",
    evidence: "noticia arancelaria (texto no estructurado) · volatilidad realizada 1 h · exposición abierta USD 1,000,000",
    confidence: 0.78,
  },
];

function pos(id: AgentId) {
  const a = AGENTS.find((x) => x.id === id)!;
  return { x: a.x, y: a.y };
}

export function AgentHypergraph() {
  const [step, setStep] = useState(-1);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function shock() {
    timers.current.forEach(clearTimeout);
    setStep(-1);
    setStartedAt(Date.now());
    timers.current = SCRIPT.map((s, i) => setTimeout(() => setStep(i), s.at + 100));
  }

  function reset() {
    timers.current.forEach(clearTimeout);
    setStep(-1);
    setStartedAt(null);
  }

  const openEdges = SCRIPT.slice(0, step + 1).filter((s) => s.edge !== undefined).map((s) => SHOCK_EDGES[s.edge!]);
  const active = step >= 0 ? SCRIPT[step].agent : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div>
        <svg viewBox="0 0 660 290" className="h-auto w-full" role="img" aria-labelledby="hg-t">
          <title id="hg-t">{`Grafo dinámico de agentes A1 a A5. Aristas dinámicas abiertas: ${openEdges.length}.`}</title>
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="currentColor" /></marker>
            <marker id="arr-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#F59E0B" /></marker>
          </defs>
          {BASE_EDGES.map(([a, b]) => {
            const p = pos(a);
            const q = pos(b);
            return <line key={`${a}${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="currentColor" strokeOpacity={0.3} strokeWidth={1.5} markerEnd="url(#arr)" />;
          })}
          {openEdges.map(([a, b]) => {
            const p = pos(a);
            const q = pos(b);
            return <line key={`hot${a}${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#F59E0B" strokeWidth={3} className="anim-dash" markerEnd="url(#arr-hot)" />;
          })}
          {AGENTS.map((a) => (
            <g key={a.id}>
              <circle cx={a.x} cy={a.y} r={30} fill={active === a.id ? "#10B981" : "transparent"} stroke={a.id === "A5" ? "#10B981" : a.id === "A3" ? "#F59E0B" : "currentColor"} strokeWidth={2.5} className={active === a.id ? "anim-pulse" : ""} />
              <text x={a.x} y={a.y + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor" className="font-mono">{a.id}</text>
              <text x={a.x} y={a.y + 48} textAnchor="middle" fontSize={11} fill="currentColor" opacity={0.8}>{a.name}</text>
            </g>
          ))}
        </svg>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={shock} className="rounded-xl bg-amber-500 px-4 py-2 font-semibold text-black hover:brightness-110">
            Simular choque geopolítico / caída súbita del dólar
          </button>
          <button type="button" onClick={reset} className="rounded-xl border border-zinc-400 px-4 py-2 text-sm">Restablecer</button>
        </div>
      </div>
      <div className="rounded-2xl bg-black p-4 font-mono text-xs text-emerald-300" role="log" aria-live="polite" aria-label="Bitácora de agentes">
        <p className="text-zinc-500">$ grafo --topologia mutable --modo demo</p>
        {step < 0 && <p className="mt-2 text-zinc-400">Flujo base A1 → A2 → A4 → A5. Pulsa el botón para provocar un choque.</p>}
        {SCRIPT.slice(0, step + 1).map((s) => (
          <p key={s.at} className="mt-2">
            <span className="text-zinc-500">+{((s.at + 100) / 1000).toFixed(1)}s </span>
            <span className="text-amber-300">[{s.agent}]</span> {s.text}
          </p>
        ))}
        {startedAt && step === SCRIPT.length - 1 && <p className="mt-3 text-zinc-400">Topología restaurada al cerrar la orden. Todo queda en auditoría.</p>}
        {step >= 3 && (
          <div className="mt-3 font-sans">
            <SemanticCard state={SEMANTIC[0]} title="Mini-recuadro semántico del choque" />
          </div>
        )}
      </div>
    </div>
  );
}
