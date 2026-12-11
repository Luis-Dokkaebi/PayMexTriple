"use client";

import { useState } from "react";
import { DEMO_PEOPLE } from "../../lib/fxcenter/approval";
import type { FxCenter } from "./useFxCenter";

interface DecisionPanelProps {
  center: FxCenter;
  onSimulate: () => void;
  onCompare: () => void;
  onReport: () => void;
}

const ANALYST = DEMO_PEOPLE.find((p) => p.role === "analista")!;

/** Panel de decisión: cinco acciones; ninguna contrata, aprueba por el usuario ni mueve dinero. */
export function DecisionPanel({ center, onSimulate, onCompare, onReport }: DecisionPanelProps) {
  const [consent, setConsent] = useState(false);
  const btn = "rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300";

  function sendToApproval() {
    if (center.approval.status === "por_analizar") center.dispatch({ type: "analizar" }, ANALYST);
    center.dispatch({ type: "enviar_a_aprobacion" }, ANALYST);
  }

  return (
    <section aria-label="Panel de decisión" className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-zinc-100">
      <p className="text-[11px] uppercase tracking-wide text-zinc-400">Panel de decisión</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={onSimulate} className={`${btn} bg-sky-400 text-[#070B14] hover:bg-sky-300`}>Simular escenarios</button>
        <button type="button" onClick={onCompare} className={`${btn} border border-white/20 hover:bg-white/5`}>Comparar coberturas</button>
        <button type="button" onClick={onReport} className={`${btn} border border-white/20 hover:bg-white/5`}>Generar reporte</button>
        <button type="button" onClick={sendToApproval} className={`${btn} border border-emerald-400/60 text-emerald-200 hover:bg-emerald-400/10`}>Enviar a aprobación humana</button>
      </div>
      <div className="rounded-xl border border-dashed border-white/20 p-3">
        <label className="flex items-start gap-2 text-xs text-zinc-300">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
          Autorizo compartir los datos de esta operación con una contraparte autorizada.
        </label>
        <button
          type="button"
          onClick={() => center.dispatch({ type: "solicitar_cotizacion", integrationAvailable: false, consent }, ANALYST)}
          className={`${btn} mt-2 w-full border border-white/20 text-zinc-300 hover:bg-white/5`}
        >
          Solicitar cotización a contraparte autorizada
          <span className="block text-[11px] font-normal text-amber-300">Función de demostración / integración pendiente</span>
        </button>
      </div>
      <p aria-live="polite" className={`min-h-[1.25rem] text-xs ${center.lastMessage ? (center.lastMessage.ok ? "text-emerald-300" : "text-amber-300") : "text-zinc-500"}`}>
        {center.lastMessage?.text ?? "Ninguna acción contrata, aprueba ni mueve fondos."}
      </p>
    </section>
  );
}
