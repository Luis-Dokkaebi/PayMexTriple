"use client";

import { useMemo, useState } from "react";
import { DEFAULT_LAB_INPUT, labAnalysis, optimizeMix, zeroCostCollar, type LabInput } from "@/shared/lib/hedgeLab";
import { fmtMXN, fmtRate, fmtUSD } from "@/shared/lib/format";
import { DataTag, PhoneBar, PhoneCard, PhoneSegmented, PhoneSlider, PhoneStat } from "@/shared/components/onboarding/phoneUi";

const DAYS = [
  { value: 30, label: "30 d" },
  { value: 60, label: "60 d" },
  { value: 90, label: "90 d" },
] as const;

const PROTECT = 18.7;
const PATHS = 2000;
const MIX_PATHS = 1000;
const MAX_FORWARD = 0.6;

const MIX_LABELS = { forward: "Forward", collar: "Collar", option: "Opción", none: "Sin cubrir" } as const;

/** Texto del costo de cada estrategia; |costo| < $1 se trata como cero (ruido de punto flotante). */
function costNote(id: string, costMxn: number): string {
  if (id === "none") return "Sin costo, sin protección";
  if (Math.abs(costMxn) < 1) return id === "collar" ? "Collar de costo cero" : "Sin costo inicial";
  if (id === "forward") return costMxn < 0 ? `Puntos forward a favor: ${fmtMXN(-costMxn)}` : `Costo de puntos forward: ${fmtMXN(costMxn)}`;
  return `Costo estimado ${fmtMXN(costMxn)}`;
}

function withCollar(base: LabInput): LabInput {
  try {
    const c = zeroCostCollar(base, PROTECT);
    return { ...base, putStrike: c.putStrike, callStrike: c.callStrike };
  } catch {
    return base;
  }
}

/** Inciso B en el teléfono: factura EX-2026-89 con el laboratorio Monte Carlo de esta app (demostrativo). */
export function IncisoPhoneDemo() {
  const [amountUsd, setAmountUsd] = useState(DEFAULT_LAB_INPUT.amountUsd);
  const [days, setDays] = useState<number>(DEFAULT_LAB_INPUT.days);

  const result = useMemo(() => {
    try {
      const input = withCollar({ ...DEFAULT_LAB_INPUT, amountUsd, days });
      const a = labAnalysis(input, PATHS);
      const mix = optimizeMix(input, { maxForward: MAX_FORWARD, premiumBudgetMxn: 0 }, MIX_PATHS);
      return { ok: true as const, a, mix, input };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Entrada inválida" };
    }
  }, [amountUsd, days]);

  return (
    <div className="space-y-4">
      <PhoneCard>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-white">Factura #EX-2026-89</p>
          <DataTag>Demostrativo</DataTag>
        </div>
        <p className="mt-1 text-sm text-zinc-400">Cobro de exportación a {fmtRate(DEFAULT_LAB_INPUT.spot)}. ¿Cuánto podrías perder y qué lo reduce?</p>
        <div className="mt-4 space-y-4">
          <PhoneSlider id="b-amount" label="Monto" value={amountUsd} min={50_000} max={1_000_000} step={10_000} display={fmtUSD(amountUsd)} onChange={setAmountUsd} />
          <PhoneSegmented label="Vencimiento" value={days} options={DAYS} onChange={setDays} />
        </div>
      </PhoneCard>

      {!result.ok ? (
        <PhoneCard tone="bad">
          <p role="alert" className="text-sm text-red-200">{result.error}</p>
        </PhoneCard>
      ) : (
        <>
          <PhoneCard>
            <p className="text-sm font-semibold text-white">Pérdida en el peor 5 % (CVaR 95)</p>
            <p className="mt-1 text-xs text-zinc-500">{PATHS.toLocaleString("en-US")} trayectorias lognormales, vol. 12 %. Menos es mejor.</p>
            <div className="mt-4 space-y-3">
              {(() => {
                const shown = result.a.strategies.filter((s) => s.applicable);
                const worst = Math.max(...shown.map((s) => s.es95), 1);
                return shown.map((s) => (
                  <div key={s.id}>
                    <PhoneBar label={s.label} value={fmtMXN(s.es95)} ratio={s.es95 / worst} color={s.id === "none" ? "#f87171" : "#38bdf8"} />
                    <p className="mt-0.5 text-[11px] text-zinc-500">{costNote(s.id, s.costMxn)}</p>
                  </div>
                ));
              })()}
            </div>
          </PhoneCard>

          <PhoneCard tone="good">
            <p className="text-sm font-semibold text-white">Mezcla sugerida (mínimo CVaR)</p>
            <p className="mt-1 text-xs text-zinc-400">Forward hasta {Math.round(MAX_FORWARD * 100)} % por línea de crédito y presupuesto de prima $0.</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(Object.keys(MIX_LABELS) as (keyof typeof MIX_LABELS)[]).map((k) => (
                <PhoneStat key={k} label={MIX_LABELS[k]} value={`${Math.round(result.mix.weights[k] * 100)} %`} />
              ))}
            </div>
            <p className="mt-3 text-sm text-zinc-200">
              CVaR 95 de la mezcla: <span className="font-semibold tabular-nums text-emerald-300">{fmtMXN(result.mix.es95)}</span>
            </p>
          </PhoneCard>

          <p className="text-xs text-zinc-500">
            Modelo lognormal de volatilidad constante con semilla fija, no GARCH + HMM. Primas y forward teóricos, no cotizaciones. Nada se contrata desde aquí.
          </p>
        </>
      )}
    </div>
  );
}
