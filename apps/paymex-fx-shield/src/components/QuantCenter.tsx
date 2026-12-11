"use client";

import { useState } from "react";
import { SIM_LABEL } from "@/shared/lib/fxcenter/case";
import { AGENTS } from "@/shared/lib/fxcenter/agents";
import { fmtMXN, fmtPct } from "@/shared/lib/format";
import { FxTopBar } from "@/shared/components/fx/FxTopBar";
import { PhoneFrame } from "@/shared/components/fx/PhoneFrame";
import { AgentGraphFx, StatusLegend } from "@/shared/components/fx/AgentGraphFx";
import { AgentDetail } from "@/shared/components/fx/AgentDetail";
import { ScenarioCards } from "@/shared/components/fx/ScenarioCards";
import { ExposureCard } from "@/shared/components/fx/ExposureCard";
import { DataGate, DataStatePicker, type DataState } from "@/shared/components/fx/DataState";
import { Term } from "@/shared/components/fx/Term";
import { useAgentRun } from "@/shared/components/fx/useAgentRun";
import { useFxCenter } from "@/shared/components/fx/useFxCenter";
import { QuantGovernance } from "./QuantGovernance";

/** Link A: el grafo de agentes es el protagonista; el teléfono muestra la vista quant móvil. */
export function QuantCenter() {
  const center = useFxCenter();
  const run = useAgentRun();
  const [selected, setSelected] = useState<string>("AG-00");
  const [state, setState] = useState<DataState>("simulacion");
  const { analysis, premium, runs } = center;
  const warnings = runs.filter((r) => run.active.has(r.id) && (r.status === "advertencia" || r.status === "crítico")).length;

  return (
    <section id="centro" aria-labelledby="quant-title" className="bg-[#070B14] text-zinc-100">
      <FxTopBar module="Centro de Riesgo Cambiario" current="A" profile="Analista cuantitativo (demo)" permissions="modelo y validación; no ejecuta" />
      <div className="mx-auto grid max-w-[1920px] gap-8 px-4 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(340px,30%)] lg:px-8">
        <div className="min-w-0 space-y-4">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wide text-sky-300">Motor cuantitativo — A</p>
              <h2 id="quant-title" className="mt-1 text-3xl font-bold">27 agentes supervisados, una operación México–China</h2>
              <p className="mt-1 max-w-2xl text-sm text-zinc-400">Cada nodo es un agente con misión, entradas, método y límites. Ninguno ejecuta, aprueba ni mueve fondos. Selecciona un nodo para ver su ficha.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={run.start} className="rounded-full bg-sky-400 px-4 py-2 text-sm font-semibold text-[#070B14] hover:bg-sky-300">{run.layer < 0 ? "Ejecutar análisis" : "Repetir análisis"}</button>
              {run.running && <button type="button" onClick={run.finish} className="rounded-full border border-white/20 px-3 py-2 text-xs">Saltar animación</button>}
              <DataStatePicker value={state} onChange={setState} />
            </div>
          </header>
          <DataGate state={state}>
            <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.08),transparent_70%)] p-2">
                <AgentGraphFx runs={runs} active={run.active} selected={selected} onSelect={setSelected} />
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2">
                  <StatusLegend />
                  <p aria-live="polite" className="font-mono text-[11px] text-zinc-400">{run.layer < 0 ? "En espera" : `Capa ${run.layer + 1} de ${run.layers.length} · ${run.active.size}/${AGENTS.length} agentes · ${warnings} advertencias`}</p>
                </div>
              </div>
              <AgentDetail id={selected} run={runs.find((r) => r.id === selected)} ran={run.active.has(selected)} />
            </div>
          </DataGate>
        </div>

        <aside aria-label="Vista quant móvil" className="lg:sticky lg:top-6 lg:self-start">
          <PhoneFrame title="Vista quant móvil">
            {analysis && premium ? (
              <div className="space-y-3 text-sm">
                <ExposureCard analysis={analysis} status={center.approval.status} compact />
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-white/5 p-2"><dt className="text-zinc-400"><Term k="var">VaR 95 %</Term></dt><dd className="font-mono">{fmtMXN(analysis.tail.var95)}</dd></div>
                  <div className="rounded-xl bg-white/5 p-2"><dt className="text-zinc-400"><Term k="es">ES 95 %</Term></dt><dd className="font-mono">{fmtMXN(analysis.tail.es95)}</dd></div>
                  <div className="rounded-xl bg-white/5 p-2"><dt className="text-zinc-400"><Term k="vol">Vol. cruce</Term></dt><dd className="font-mono">{fmtPct(analysis.vol)}</dd></div>
                  <div className="rounded-xl bg-white/5 p-2"><dt className="text-zinc-400"><Term k="premium">Prima indicativa</Term></dt><dd className="font-mono">{fmtMXN(premium.totalMxn)}</dd></div>
                </dl>
                <p className="text-[11px] text-zinc-400">Prima indicativa no vinculante · {fmtPct(premium.pctOfExposure, 2)} del valor.</p>
                <ScenarioCards analysis={analysis} compact />
                <p className="rounded-xl bg-white/5 p-2 text-xs">Agentes que participaron: <span className="font-mono">{run.active.size}/{AGENTS.length}</span>{run.done ? ` · ${warnings} con advertencia` : ""}</p>
                <p className="text-center font-mono text-[10px] text-amber-300">{SIM_LABEL}</p>
              </div>
            ) : <p className="text-xs text-zinc-400">Sin datos.</p>}
          </PhoneFrame>
        </aside>
      </div>
      {analysis && premium && <QuantGovernance center={center} />}
    </section>
  );
}
