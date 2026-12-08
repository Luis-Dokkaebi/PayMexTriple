"use client";

import { HedgeCalculator } from "@/shared/components/HedgeCalculator";
import { Tag } from "@/shared/components/Tag";
import { fmtMXN, fmtPct, fmtUSD } from "@/shared/lib/format";
import type { ExposurePoint } from "@/lib/trade/risk";

interface RiskModuleProps {
  exposure: readonly ExposurePoint[];
  usdPayable: number;
  domestic: boolean;
  spot: number;
  grossMargin: number;
  netMargin: number;
}

/** Módulo Pay Mex Risk dentro del flujo de compra: pérdidas 30/60/90, costo de cubrirse y contraparte habilitada. */
export function RiskModule({ exposure, usdPayable, domestic, spot, grossMargin, netMargin }: RiskModuleProps) {
  if (domestic) {
    return (
      <div className="anim-fade-up rounded-xl border-2 border-emerald-500 p-4 text-sm">
        <p className="font-semibold">Proveedor nacional: pagas en pesos.</p>
        <p className="mt-1">Sin exposición cambiaria que cubrir. Pay Mex Risk queda en espera para tus compras en dólares.</p>
      </div>
    );
  }
  return (
    <div className="anim-fade-up space-y-4 rounded-2xl border-2 border-pm-accent p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">Pay Mex Risk · exposición de {fmtUSD(usdPayable)} (≈ {fmtMXN(usdPayable * spot)})</p>
        <Tag kind="Demostrativo" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <caption className="sr-only">Pérdida potencial y costo de cubrirse por plazo de pago</caption>
          <thead className="text-left text-xs uppercase text-zinc-500">
            <tr>
              <th scope="col" className="py-1">Pago a</th>
              <th scope="col">Pérdida si el dólar sube (95 %)</th>
              <th scope="col">Costo forward</th>
              <th scope="col">Costo opción (call ATM)</th>
            </tr>
          </thead>
          <tbody>
            {exposure.map((p) => (
              <tr key={p.days} className={`border-t border-zinc-200 font-mono dark:border-zinc-800 ${p.days === 60 ? "font-semibold" : ""}`}>
                <td className="py-1.5 font-sans">{p.days} días{p.days === 60 && " · tu caso"}</td>
                <td className="text-red-600 dark:text-red-400">−{fmtMXN(p.loss95Mxn)}</td>
                <td>{fmtMXN(p.forwardCostMxn)}</td>
                <td>{fmtMXN(p.optionCostMxn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
          <p className="text-xs text-zinc-500">Margen bruto (sin cubrir)</p>
          <p className="font-mono font-semibold">{fmtPct(grossMargin)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
          <p className="text-xs text-zinc-500">Margen neto con forward a 60 días</p>
          <p className="font-mono font-semibold text-emerald-700 dark:text-pm-accent">{fmtPct(netMargin)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
          <p className="text-xs text-zinc-500">Contraparte habilitada</p>
          <p className="font-semibold">Banco Tier-1 · CVA bajo umbral</p>
          <p className="text-xs text-zinc-500">Tipo de institución; sin acuerdos firmados.</p>
        </div>
      </div>
      <p className="text-xs text-zinc-500">
        Pay Mex orquesta; la institución habilitada asume el riesgo. Ningún agente contrata coberturas sin aprobación humana. Tasas MXN 9 % / USD 4 %
        y volatilidad 12 % demostrativas.
      </p>
      <details>
        <summary className="cursor-pointer text-sm font-semibold">Abrir calculadora completa (forward vs. opción vs. no cubrirse)</summary>
        <div className="mt-3">
          <HedgeCalculator key={usdPayable} compact idPrefix="c-risk" initial={{ side: "import", amountUsd: usdPayable, days: 60, spot, strike: spot }} />
        </div>
      </details>
    </div>
  );
}
