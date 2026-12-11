"use client";

import { useState } from "react";
import { shieldQuote } from "@/shared/lib/hedge";
import { fmtMXN, fmtUSD } from "@/shared/lib/format";
import { Tag } from "@/shared/components/Tag";

const ORDER_USD = 25000;
const RATE = 19;
const PREMIUMS: Record<number, number> = { 30: 0.01, 60: 0.015, 90: 0.02 };

type Step = "cart" | "offer" | "done";

export function CheckoutFlow() {
  const [step, setStep] = useState<Step>("cart");
  const [insured, setInsured] = useState(true);
  const [days, setDays] = useState(60);
  const q = shieldQuote({ side: "export", amountUsd: ORDER_USD, agreedRate: RATE, premiumPct: PREMIUMS[days] });

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-zinc-200 bg-white p-5 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Checkout Pay Mex</p>
        <Tag kind="Demostrativo" />
      </div>
      <ol className="mt-3 flex gap-2 text-xs" aria-label="Pasos">
        {(["cart", "offer", "done"] as const).map((s, i) => (
          <li key={s} aria-current={step === s ? "step" : undefined} className={`flex-1 rounded-full py-1 text-center ${step === s ? "bg-pm-deep text-white" : "bg-zinc-100 dark:bg-zinc-800"}`}>
            {i + 1}. {s === "cart" ? "Operación" : s === "offer" ? "Protección" : "Listo"}
          </li>
        ))}
      </ol>

      {step === "cart" && (
        <div className="mt-5 space-y-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">Venta de exportación · cobro diferido</p>
          <p className="font-mono text-2xl font-semibold">{fmtUSD(ORDER_USD)}</p>
          <p className="text-sm">Valor hoy: <span className="font-mono">{fmtMXN(ORDER_USD * RATE)}</span></p>
          <button type="button" onClick={() => setStep("offer")} className="w-full rounded-xl bg-pm-deep py-3 font-semibold text-white hover:bg-pm-deep/90">
            Sí, lo compro
          </button>
        </div>
      )}

      {step === "offer" && (
        <div className="mt-5 space-y-4">
          <label className="flex items-start gap-3 rounded-xl border-2 border-pm-accent p-3">
            <input type="checkbox" checked={insured} onChange={(e) => setInsured(e.target.checked)} className="mt-1 h-4 w-4 accent-pm-deep" />
            <span>
              <span className="block font-semibold">Protege el precio con cobertura sintética</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-300">Pay Mex FX Shield busca conservar tu valor pactado; el riesgo base se muestra en la Tarjeta del Uno.</span>
            </span>
          </label>
          {insured && (
            <fieldset>
              <legend className="text-sm font-medium">Plazo de protección</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[30, 60, 90].map((d) => (
                  <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={`rounded-lg border py-2 text-sm ${days === d ? "border-pm-deep bg-pm-deep text-white" : "border-zinc-300 dark:border-zinc-700"}`}>
                    {d} días
                    <span className="block font-mono text-xs opacity-80">{(PREMIUMS[d] * 100).toFixed(1)} %</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt>Valor pactado</dt><dd className="font-mono">{fmtMXN(q.agreedMxn)}</dd></div>
            {insured && <div className="flex justify-between"><dt>Prima</dt><dd className="font-mono">{fmtMXN(q.premiumMxn)}</dd></div>}
            <div className="flex justify-between border-t border-zinc-200 pt-1 font-semibold dark:border-zinc-700"><dt>Valor protegido (escenario)</dt><dd className="font-mono">{insured ? fmtMXN(q.protectedMxn) : "Sin protección"}</dd></div>
          </dl>
          <button type="button" onClick={() => setStep("done")} className="w-full rounded-xl bg-pm-deep py-3 font-semibold text-white hover:bg-pm-deep/90">
            Confirmar
          </button>
        </div>
      )}

      {step === "done" && (
        <div className="mt-5 space-y-3 text-center">
          <p className="text-lg font-semibold">{insured ? "Protección preparada (simulación)" : "Operación sin protección"}</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            {insured
              ? `Escenario simulado: con una cobertura contratada con una institución autorizada recibirías alrededor de ${fmtMXN(q.protectedMxn)} en ${days} días. No es una garantía ni una cotización.`
              : "Tu cobro quedará expuesto al tipo de cambio del día en que llegue el dinero."}
          </p>
          <button type="button" onClick={() => setStep("cart")} className="text-sm underline">
            Reiniciar demo
          </button>
        </div>
      )}
    </div>
  );
}
