"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { buildIntentTree, defaultBudget, runOrchestrator, type Budget } from "@/lib/agents/engine";
import { matchCategory, MAX_INTENT_LENGTH, sanitizeIntent } from "@/lib/agents/intent";
import { POLICY } from "@/lib/governance/policies";
import { AgentGraph } from "./AgentGraph";
import { EvolutionPanel } from "./EvolutionPanel";
import { LiveEdges } from "./LiveEdges";
import { TradeResults, type TradeSignals } from "./TradeResults";

const PROFILES = [
  { id: "emprendedor", label: "Emprendedor", example: "Botas para mujer en tendencia para Navidad", qty: 300 },
  { id: "creador", label: "Creador / Shopify", example: "Lámparas minimalistas para mi tienda", qty: 800 },
  { id: "consumidor", label: "Consumidor", example: "Suéteres navideños personalizados", qty: 150 },
] as const;
const PLACEHOLDERS = PROFILES.map((p) => p.example);
const EVENT_MS = 110;
const STAGE_MS = 650;
const RESULT_STAGES = 4;
const LOW_BUDGET: Budget = { maxDepth: 4, maxNodes: 8, maxCostUsd: 0.5 };

type ProfileId = (typeof PROFILES)[number]["id"];

export function DynamicDemo() {
  const [text, setText] = useState("");
  const [profile, setProfile] = useState<ProfileId>("emprendedor");
  const [location, setLocation] = useState("");
  const [intent, setIntent] = useState<string | null>(null);
  const [budget, setBudget] = useState<Budget>(defaultBudget());
  const [lowBudget, setLowBudget] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [stage, setStage] = useState(0);
  const [killSwitch, setKillSwitch] = useState(false);
  const [ph, setPh] = useState(0);
  const [signals, setSignals] = useState<TradeSignals | null>(null);
  const graphRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setInterval(() => setPh((p) => (p + 1) % PLACEHOLDERS.length), 2200);
    return () => clearInterval(id);
  }, []);

  const tree = useMemo(() => buildIntentTree(intent ?? "…"), [intent]);
  const run = useMemo(() => (intent ? runOrchestrator(tree, budget) : null), [intent, tree, budget]);
  const match = useMemo(() => matchCategory(intent ?? ""), [intent]);
  const events = run?.events ?? [];
  const playedAll = cursor >= events.length;

  useEffect(() => {
    if (!run || killSwitch) return;
    if (!playedAll) {
      const id = setTimeout(() => setCursor((c) => c + 1), EVENT_MS);
      return () => clearTimeout(id);
    }
    if (!run.halted && stage < RESULT_STAGES) {
      const id = setTimeout(() => setStage((s) => s + 1), STAGE_MS);
      return () => clearTimeout(id);
    }
  }, [run, cursor, playedAll, stage, killSwitch]);

  const { spawned, done } = useMemo(() => {
    const s = new Set<string>();
    const d = new Set<string>();
    events.slice(0, cursor).forEach((e) => {
      if (e.type === "spawn") s.add(e.id);
      if (e.type === "done") d.add(e.id);
    });
    return { spawned: s, done: d };
  }, [events, cursor]);
  const prunedSet = useMemo(() => new Set(stage >= 2 ? (signals?.pruned ?? []) : []), [stage, signals]);
  const halt = playedAll && run?.halted ? events.find((e) => e.type === "budget_exceeded") : undefined;

  function start(e?: FormEvent, value?: string) {
    e?.preventDefault();
    const clean = sanitizeIntent(value ?? (text || PLACEHOLDERS[ph]));
    if (!clean) return;
    setText(clean);
    setIntent(clean);
    setBudget(lowBudget ? LOW_BUDGET : defaultBudget());
    setCursor(0);
    setStage(0);
    setKillSwitch(false);
    setSignals(null);
    requestAnimationFrame(() => graphRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function extendBudget() {
    setBudget(defaultBudget());
    setCursor(0);
    setStage(0);
  }

  const qty = PROFILES.find((p) => p.id === profile)?.qty ?? 300;

  return (
    <>
      <section className="relative overflow-hidden bg-pm-ink px-4 pb-20 pt-20 text-pm-paper">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-30" style={{ background: "radial-gradient(60% 50% at 70% 10%, #6B4EFF55, transparent), radial-gradient(50% 50% at 10% 90%, #19C37D44, transparent)" }} />
        <div className="relative mx-auto max-w-4xl text-center">
          <span className="inline-block rounded-full border border-kiilo-light/50 px-3 py-1 text-xs text-kiilo-light">
            Powered by Kiilonova · Arquitectura de Agentes Semánticos Autoevolutivos
          </span>
          <form onSubmit={start} className="mx-auto mt-8 max-w-2xl" role="search" aria-label="Intención de compra o venta">
            <h1>
              <label htmlFor="intent" className="block text-balance text-4xl font-bold tracking-tight sm:text-6xl">¿Qué quieres vender o comprar?</label>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-pm-paper/75">
              Comprar a ciegas y pagar en dólares quema margen: Pay Mex te dice qué vender, dónde comprarlo, cuánto cuesta en México y cómo protegerlo.
            </p>
            <div className="mt-8 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:flex-row">
              <input
                id="intent"
                value={text}
                maxLength={MAX_INTENT_LENGTH}
                onChange={(e) => setText(e.target.value)}
                placeholder={PLACEHOLDERS[ph]}
                className="min-w-0 flex-1 rounded-xl px-4 py-3 text-lg text-pm-ink outline-none placeholder:text-zinc-400"
              />
              <button type="submit" className="rounded-xl bg-pm-accent px-6 py-3 font-semibold text-pm-ink hover:brightness-110">Buscar</button>
            </div>
            <p className="mt-6 text-sm text-pm-paper/70">O empieza con un perfil:</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {PROFILES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={profile === p.id && intent === p.example}
                  onClick={() => {
                    setProfile(p.id);
                    start(undefined, p.example);
                  }}
                  className={`rounded-2xl border p-3 text-left transition hover:bg-white/10 ${profile === p.id && intent === p.example ? "border-pm-accent bg-white/10" : "border-pm-paper/25"}`}
                >
                  <span className="block text-sm font-semibold">{p.label}</span>
                  <span className="mt-1 block text-xs text-pm-paper/75">«{p.example}»</span>
                </button>
              ))}
            </div>
            <details className="mt-4 text-sm text-pm-paper/70">
              <summary className="cursor-pointer">Opciones avanzadas</summary>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                <label className="flex items-center gap-2">
                  <span>Ubicación (opcional)</span>
                  <input value={location} maxLength={40} onChange={(e) => setLocation(sanitizeIntent(e.target.value))} placeholder="p. ej. Monterrey" className="w-36 rounded-lg bg-white/10 px-2 py-1 text-pm-paper outline-none placeholder:text-pm-paper/40" />
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={lowBudget} onChange={(e) => setLowBudget(e.target.checked)} className="accent-pm-accent" />
                  Presupuesto de recursión bajo (demo)
                </label>
              </div>
            </details>
          </form>
        </div>
      </section>

      {intent && run && (
        <section ref={graphRef} id="demo" aria-labelledby="demo-title" className="scroll-mt-16 px-4 py-12">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="demo-title" className="text-2xl font-semibold">
                El grafo cobra vida
              </h2>
              <button
                type="button"
                onClick={() => setKillSwitch((k) => !k)}
                aria-pressed={killSwitch}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${killSwitch ? "bg-red-600 text-white" : "border-2 border-red-600 text-red-600"}`}
              >
                {killSwitch ? "Detenido · reanudar" : "Kill switch global"}
              </button>
            </div>
            <div className="grid gap-3 text-sm sm:grid-cols-4" aria-live="polite">
              <Meter label="Agentes" value={spawned.size} max={budget.maxNodes} />
              <Meter label="Profundidad" value={Math.max(0, ...events.slice(0, cursor).map((e) => (e.type === "spawn" ? e.depth : 0)))} max={budget.maxDepth} />
              <Meter label="Costo (USD)" value={+(spawned.size * 0.004).toFixed(3)} max={budget.maxCostUsd} />
              <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Política</p>
                <p className="font-mono">{POLICY.version} · solo lectura</p>
              </div>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <AgentGraph tree={tree} spawned={spawned} done={done} haltedAt={halt?.id ?? null} pruned={prunedSet} />
            </div>
            {stage >= 2 && <LiveEdges signals={signals} />}
            {halt && halt.type === "budget_exceeded" && (
              <div role="alertdialog" aria-label="Presupuesto de recursión excedido" className="rounded-xl border-2 border-pm-gold p-4">
                <p className="font-semibold">La recursión tiene presupuesto: {halt.reason}.</p>
                <p className="mt-1 text-sm">El sistema se detiene y te pregunta en lugar de seguir.</p>
                <button type="button" onClick={extendBudget} className="mt-3 rounded-lg bg-pm-deep px-4 py-2 text-sm font-semibold text-white dark:bg-pm-accent dark:text-pm-ink">
                  Autorizo ampliar al presupuesto estándar ({POLICY.recursion.maxNodes} agentes)
                </button>
              </div>
            )}
            {killSwitch && <p role="status" className="font-semibold text-red-600">Interruptor de emergencia activo: ningún agente avanza ni ejecuta acciones.</p>}

            <TradeResults
              key={`${intent}-${qty}`}
              intent={intent}
              categoryKey={match.key}
              category={match.category}
              qty={qty}
              location={location}
              stage={stage}
              killSwitch={killSwitch}
              onSignals={setSignals}
            />

            {stage >= RESULT_STAGES && (
              <section aria-labelledby="evo-title" className="anim-fade-up rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <h3 id="evo-title" className="mb-4 text-lg font-semibold">Panel de autoevolución</h3>
                <EvolutionPanel key={match.category.flow} flow={match.category.flow} globalKill={killSwitch} />
              </section>
            )}
          </div>
        </section>
      )}
    </>
  );
}

function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="font-mono">{value} / {max}</p>
      <div className="mt-1 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
        <div className={`h-1.5 rounded-full ${pct >= 100 ? "bg-red-500" : "bg-pm-accent"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
