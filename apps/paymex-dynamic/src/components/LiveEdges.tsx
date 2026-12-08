"use client";

import { useState } from "react";
import { fmtUSD } from "@/shared/lib/format";
import { SemanticCard, type SemanticState } from "@/shared/components/SemanticCard";
import type { TradeSignals } from "./TradeResults";

type EdgeId = "ab" | "br";

const QUESTIONS: Record<EdgeId, string> = {
  ab: "¿El proveedor elegido llega antes del 15 de diciembre para vender en Navidad?",
  br: "¿Cuántos dólares se pagan, a qué plazo y cuánto cuesta cubrirlos sin perder margen?",
};

/** Estado semántico de cada arista: pregunta exacta, evidencia y confianza (demostrativo). */
function edgeState(edge: EdgeId, s: TradeSignals): SemanticState {
  if (edge === "ab") {
    const pruned = s.pruned.length > 0 ? `${s.pruned.length} proveedor(es) podado(s)` : "ningún proveedor podado";
    return {
      signal: "Tendencia de demanda del paso 1 + fecha de pedido + días de fabricación y tránsito.",
      hypothesis: s.onTime ? `${s.supplier} llega antes del corte navideño.` : "Ningún proveedor llega a tiempo con este flete.",
      action: s.onTime ? `B elige ${s.supplier}; ${pruned}.` : "B propone flete aéreo o adelantar el pedido.",
      evidence: `Calendario de fabricación + tránsito por proveedor; corte 15 dic; ${pruned}.`,
      confidence: s.onTime ? 0.85 : 0.9,
    };
  }
  return s.usdPayable > 0
    ? {
        signal: `Cotización de ${s.supplier} en USD con pago a 60 días.`,
        hypothesis: `${fmtUSD(s.usdPayable)} expuestos al tipo de cambio hasta el pago (o hasta τ si hay retraso).`,
        action: "Risk suma el costo del forward a 60 días al costo unitario: el margen neto ya incluye la cobertura.",
        evidence: "Cotización del proveedor (mercancía + flete), plazo de pago y curva forward demostrativa MXN 9 % / USD 4 %.",
        confidence: 0.8,
      }
    : {
        signal: "Proveedor nacional: factura en pesos.",
        hypothesis: "Sin exposición cambiaria.",
        action: "Risk queda en espera; solo se vigila la fecha de llegada.",
        evidence: "Moneda de la factura: MXN.",
        confidence: 0.95,
      };
}

/** Aristas vivas entre orquestadores: A → B (¿llega para Navidad?) y B → Risk (pago en USD a 60 días). */
export function LiveEdges({ signals }: { signals: TradeSignals | null }) {
  const [openEdge, setOpenEdge] = useState<EdgeId | null>(null);
  const ab = signals ? (signals.onTime ? `Sí · ${signals.supplier}` : "No: adelanta el pedido o usa aéreo") : "esperando sourcing…";
  const br = signals
    ? signals.usdPayable > 0
      ? `${fmtUSD(signals.usdPayable)} a 60 días · costo de cobertura incluido en margen neto`
      : "Proveedor nacional: pago en MXN, sin exposición"
    : "esperando costo puesto…";
  const nodes = [
    ["A", "Market Intelligence"],
    ["B", "Global Sourcing"],
    ["R", "Pay Mex Risk"],
  ] as const;
  return (
    <div className="rounded-2xl border border-kiilo/40 p-4" aria-live="polite">
      <p className="text-xs font-semibold uppercase tracking-wide text-kiilo dark:text-kiilo-light">Aristas vivas entre orquestadores</p>
      <div className="mt-3 grid items-center gap-2 sm:grid-cols-[auto_1fr_auto_1fr_auto]">
        {nodes.map(([id, label], i) => (
          <div key={id} className="contents">
            <div className="rounded-xl bg-pm-deep px-3 py-2 text-center text-sm text-white dark:bg-pm-accent dark:text-pm-ink">
              <span className="font-mono">{id}</span> · {label}
            </div>
            {i < nodes.length - 1 && (
              <div className="flex flex-col items-center text-center text-xs">
                <svg viewBox="0 0 100 8" className="h-2 w-full" aria-hidden preserveAspectRatio="none">
                  <line x1="0" y1="4" x2="100" y2="4" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" className={signals ? "anim-dash text-kiilo" : "text-zinc-400"} />
                </svg>
                <button
                  type="button"
                  disabled={!signals}
                  aria-expanded={openEdge === (i === 0 ? "ab" : "br")}
                  onClick={() => setOpenEdge((cur) => (cur === (i === 0 ? "ab" : "br") ? null : i === 0 ? "ab" : "br"))}
                  className="mt-1 rounded-full border border-kiilo/50 px-2 py-0.5 font-semibold hover:bg-kiilo/10 disabled:opacity-50"
                >
                  {i === 0 ? "¿Llega antes del 15 dic?" : "Exposición cambiaria"} · ver evidencia
                </button>
                <span className="text-zinc-600 dark:text-zinc-300">{i === 0 ? ab : br}</span>
              </div>
            )}
          </div>
        ))}
      </div>
      {signals && openEdge && (
        <div className="mt-3">
          <SemanticCard state={edgeState(openEdge, signals)} title={`Pregunta semántica de la arista ${openEdge === "ab" ? "A → B" : "B → Risk"}: ${QUESTIONS[openEdge]}`} />
        </div>
      )}
      {signals && signals.pruned.length > 0 && (
        <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-300">Autoevolución: {signals.pruned.length} proveedor(es) podado(s) del grafo por no llegar a tiempo.</p>
      )}
    </div>
  );
}
