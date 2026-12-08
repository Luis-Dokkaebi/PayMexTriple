"use client";

import { useState } from "react";

export interface FxAgent {
  id: string;
  fn: string;
  perm: string;
}

export const FX_AGENTS: readonly FxAgent[] = [
  { id: "FX-00", fn: "Recibe la operación y coordina el análisis", perm: "Lectura + orquestación" },
  { id: "FX-01", fn: "Lee facturas, contratos y órdenes de compra", perm: "Lectura de documentos" },
  { id: "FX-02", fn: "Identifica moneda, importe y fecha de cobro", perm: "Lectura" },
  { id: "FX-03", fn: "Calcula la exposición cambiaria", perm: "Cálculo" },
  { id: "FX-04", fn: "Volatilidad y escenarios (subagentes: histórica, correlaciones, Monte Carlo, estrés)", perm: "Cálculo" },
  { id: "FX-05", fn: "Riesgo geopolítico y macroeconómico", perm: "Lectura de fuentes públicas" },
  { id: "FX-06", fn: "Simula forwards, opciones y collars", perm: "Cálculo" },
  { id: "FX-07", fn: "Compara contrapartes y cotizaciones verificables", perm: "Solicita cotizaciones" },
  { id: "FX-08", fn: "Liquidez, garantías y riesgo de contraparte", perm: "Cálculo" },
  { id: "FX-09", fn: "Documentación, cumplimiento y autorizaciones", perm: "Prepara expediente" },
  { id: "FX-10", fn: "Supervisa la cobertura y concilia el resultado", perm: "Lectura + alertas" },
];

/** Flujo en línea FX-00 → FX-10 con detalle por agente (tooltip accesible por teclado). */
export function AgentFlow() {
  const [active, setActive] = useState(0);
  const agent = FX_AGENTS[active];

  return (
    <div>
      <ol className="flex snap-x gap-2 overflow-x-auto pb-3" aria-label="Flujo de agentes">
        {FX_AGENTS.map((a, i) => (
          <li key={a.id} className="flex shrink-0 snap-start items-center gap-2">
            <button
              type="button"
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              aria-pressed={i === active}
              aria-describedby="agent-detail"
              title={`${a.id}: ${a.fn}`}
              className={`rounded-xl border px-3 py-2 font-mono text-sm font-semibold transition ${
                i === active ? "border-pm-deep bg-pm-deep text-white dark:border-pm-accent dark:bg-pm-accent dark:text-pm-ink" : "border-zinc-300 hover:border-pm-deep dark:border-zinc-700"
              }`}
            >
              {a.id}
            </button>
            {i < FX_AGENTS.length - 1 && <span aria-hidden className="text-zinc-400">→</span>}
          </li>
        ))}
      </ol>
      <div id="agent-detail" role="status" className="mt-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="font-mono text-sm text-pm-deep dark:text-pm-accent">{agent.id}</p>
        <p className="mt-1 text-lg font-semibold">{agent.fn}</p>
        <p className="mt-2 text-sm"><span className="text-zinc-500">Permisos: </span><span className="font-mono">{agent.perm}</span></p>
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">Agentes FX con función y permisos</caption>
          <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-900">
            <tr>
              <th scope="col" className="px-4 py-2">Agente</th>
              <th scope="col" className="px-4 py-2">Función</th>
              <th scope="col" className="px-4 py-2">Permisos</th>
            </tr>
          </thead>
          <tbody>
            {FX_AGENTS.map((a) => (
              <tr key={a.id} className="border-t border-zinc-200 dark:border-zinc-800">
                <th scope="row" className="px-4 py-2 text-left font-mono">{a.id}</th>
                <td className="px-4 py-2">{a.fn}</td>
                <td className="px-4 py-2 font-mono text-xs">{a.perm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-6 rounded-2xl border-2 border-pm-gold p-5 text-lg font-semibold">
        Ningún agente contrata, firma ni mueve fondos; eso lo aprueba una persona y lo ejecuta la contraparte autorizada.
      </p>
    </div>
  );
}
