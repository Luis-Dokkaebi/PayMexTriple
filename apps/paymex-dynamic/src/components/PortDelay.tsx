"use client";

import { useMemo, useState } from "react";
import { CONGESTED_PORT, MAX_MISS_PROB, portDelayCycle } from "@/lib/trade/delay";
import { EvolutionTrace } from "@/shared/components/EvolutionTrace";
import { Tag } from "@/shared/components/Tag";
import { fmtMXN, fmtPct } from "@/shared/lib/format";

const POLICY_V1 = "v1.0";
const BASE_DAYS = 60;

interface PortDelayProps {
  usdPayable: number;
  spot: number;
  rates: { rDomestic: number; rForeign: number; vol: number };
  slackDays: number;
  netPrice: number;
  qty: number;
  netMargin: number;
}

/** Retraso logístico como tiempo de paro τ: alarga la exposición S_τ y dispara un ciclo de autoevolución verificable. */
export function PortDelay({ usdPayable, spot, rates, slackDays, netPrice, qty, netMargin }: PortDelayProps) {
  const [congested, setCongested] = useState(false);
  const [version, setVersion] = useState(POLICY_V1);
  const cycle = useMemo(
    () =>
      congested && version === POLICY_V1
        ? portDelayCycle({ usd: usdPayable, spot, ...rates, baseDays: BASE_DAYS, slackDays, version: POLICY_V1, netPrice, qty, netMargin })
        : null,
    [congested, version, usdPayable, spot, rates, slackDays, netPrice, qty, netMargin],
  );

  function toggle() {
    setCongested((v) => !v);
    setVersion(POLICY_V1);
  }

  return (
    <div className="mt-4 space-y-3 rounded-xl border border-kiilo/40 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">Retraso logístico como tiempo de paro τ</p>
        <div className="flex items-center gap-2">
          <Tag kind="Modelo Kiilonova" />
          <span className="rounded-full bg-violet-600 px-2 py-0.5 font-mono text-xs text-white">Política {version}</span>
        </div>
      </div>
      <p className="text-zinc-600 dark:text-zinc-300">
        El pago en dólares vence al recibir la mercancía. Si el barco se retrasa, el pago ya no ocurre en {BASE_DAYS} días sino en τ = {BASE_DAYS} + D: la
        exposición cambiaria dura más que la cobertura.
      </p>
      <button type="button" aria-pressed={congested} onClick={toggle} className="rounded-xl bg-kiilo px-4 py-2 font-semibold text-white hover:brightness-110">
        {congested ? "Quitar congestión portuaria" : "Simular congestión portuaria"}
      </button>
      {cycle && (
        <dl className="grid gap-2 font-mono text-xs sm:grid-cols-4">
          <Metric label="P(retraso) · media" value={`${fmtPct(CONGESTED_PORT.prob, 0)} · ${CONGESTED_PORT.meanDays} días`} />
          <Metric label="E[τ] · τ₉₅" value={`${cycle.before.expectedDays.toFixed(0)} · ${cycle.before.p95Days.toFixed(0)} días`} />
          <Metric label="Pérdida 95 % sin cubrir: en T → en τ" value={`${fmtMXN(cycle.before.loss95BaseMxn)} → ${fmtMXN(cycle.before.loss95DelayMxn)}`} />
          <Metric label={`P(no llegar al 15 dic) · límite ${fmtPct(MAX_MISS_PROB, 0)}`} value={fmtPct(cycle.after.missProb, 1)} />
        </dl>
      )}
      <EvolutionTrace
        cycle={cycle}
        idle={version === POLICY_V1 ? "Puerto en calma. Activa la congestión para ver el ciclo: desviación, mutación de la arista B → Risk, invariantes y nueva política." : `Política ${version} activa: forward extendido a τ₉₅. Sin nuevas desviaciones.`}
      />
      {cycle?.allPass && (
        <button type="button" onClick={() => setVersion(cycle.to)} className="rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white hover:bg-violet-500">
          Aprobar y activar {cycle.to} (persona)
        </button>
      )}
      {usdPayable === 0 && <p className="text-xs text-zinc-500">Proveedor nacional: el retraso afecta la fecha de llegada, no el tipo de cambio.</p>}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-800">
      <dt className="font-sans text-zinc-500">{label}</dt>
      <dd className="mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}
