"use client";

import { useState } from "react";
import { ASSETS, DEFAULT_SYNTHETIC, syntheticHedge, type AssetId } from "@/lib/quant";
import { fmtMXN, fmtRate, fmtUSD } from "@/shared/lib/format";
import { DataTag, PhoneBar, PhoneCard, PhoneSegmented, PhoneSlider, PhoneStat } from "@/shared/components/onboarding/phoneUi";

const DAYS = [
  { value: 30, label: "30 d" },
  { value: 60, label: "60 d" },
  { value: 90, label: "90 d" },
] as const;

const SCENARIOS = [
  { value: 17, label: "Baja a 17.00" },
  { value: 16, label: "Choque a 16.00" },
] as const;

/** Inciso A en el teléfono: la «Tarjeta del Uno» con el motor sintético de esta app (demostrativo). */
export function IncisoPhoneDemo() {
  const [amountUsd, setAmountUsd] = useState(DEFAULT_SYNTHETIC.amountUsd);
  const [days, setDays] = useState<number>(DEFAULT_SYNTHETIC.days);
  const [sT, setST] = useState<number>(17);
  const [asset, setAsset] = useState<AssetId>(DEFAULT_SYNTHETIC.asset);
  const [correlation, setCorrelation] = useState(1);

  const r = syntheticHedge({ ...DEFAULT_SYNTHETIC, amountUsd, days, sT, asset, correlationRealized: correlation });
  const scale = Math.max(Math.abs(r.unhedgedLossMxn), Math.abs(r.surplusMxn), 1);
  const ok = r.surplusMxn >= 0;

  return (
    <div className="space-y-4">
      <PhoneCard>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-white">Tarjeta del Uno</p>
          <DataTag>Demostrativo</DataTag>
        </div>
        <p className="mt-1 text-sm text-zinc-400">
          Factura de exportación pactada a {fmtRate(DEFAULT_SYNTHETIC.s0)}. Mueve los controles y mira qué pasa si el dólar cae.
        </p>
        <div className="mt-4 space-y-4">
          <PhoneSlider id="a-amount" label="Monto de la factura" value={amountUsd} min={100_000} max={3_000_000} step={50_000} display={fmtUSD(amountUsd)} onChange={setAmountUsd} />
          <PhoneSegmented label="Plazo de cobro" value={days} options={DAYS} onChange={setDays} />
          <PhoneSegmented label="Escenario del dólar" value={sT} options={SCENARIOS} onChange={setST} />
          <label className="block text-sm text-zinc-300" htmlFor="a-asset">
            Activo del portafolio
            <select id="a-asset" value={asset} onChange={(e) => setAsset(e.target.value as AssetId)} className="mt-2 min-h-11 w-full rounded-xl border border-white/15 bg-[#0B1120] px-3 text-white">
              {ASSETS.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </label>
          <PhoneSlider id="a-corr" label="Correlación que se cumple" value={correlation} min={0} max={1} step={0.05} display={`${Math.round(correlation * 100)} %`} onChange={setCorrelation} />
        </div>
      </PhoneCard>

      <PhoneCard tone={ok ? "good" : "bad"}>
        <div className="grid grid-cols-2 gap-3">
          <PhoneStat label="Sin cobertura" value={fmtMXN(r.unhedgedLossMxn)} tone="text-red-300" />
          <PhoneStat label={ok ? "Con el motor: excedente" : "Con el motor: déficit"} value={fmtMXN(r.surplusMxn)} tone={ok ? "text-emerald-300" : "text-red-300"} />
        </div>
        <div className="mt-4 space-y-3">
          <PhoneBar label="Pérdida sin cobertura" value={fmtMXN(r.unhedgedLossMxn)} ratio={Math.abs(r.unhedgedLossMxn) / scale} color="#f87171" />
          <PhoneBar label="Resultado neto con el motor" value={fmtMXN(r.surplusMxn)} ratio={Math.abs(r.surplusMxn) / scale} color={ok ? "#34d399" : "#f87171"} />
        </div>
        {correlation < 0.6 && (
          <p className="mt-3 text-xs text-amber-200">La correlación se rompió: la conservación deja de cumplirse. Por eso es una hipótesis, no una promesa.</p>
        )}
      </PhoneCard>

      <PhoneCard>
        <p className="text-sm font-semibold text-white">Patas de la cobertura sintética</p>
        <ul className="mt-2 divide-y divide-white/10">
          {r.legs.map((l) => (
            <li key={l.id} className="py-2.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-zinc-200">{l.label}</span>
                <span className={`shrink-0 font-semibold tabular-nums ${l.payoffMxn >= 0 ? "text-emerald-300" : "text-red-300"}`}>{fmtMXN(l.payoffMxn)}</span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500">Peso {Math.round(l.weight * 100)} % · {l.detail}</p>
            </li>
          ))}
          <li className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
            <span className="text-zinc-400">Costos de transacción</span>
            <span className="tabular-nums text-zinc-300">{fmtMXN(-r.costsMxn)}</span>
          </li>
        </ul>
        <p className="mt-2 text-xs text-zinc-500">Cálculo local con supuestos fijos (vol. 12 %, tasas 9 % / 4 %). Sin datos de mercado en vivo y sin ejecutar operaciones.</p>
      </PhoneCard>
    </div>
  );
}
