"use client";

import { useMemo, useState } from "react";
import { percentile, simulateFan, simulateTerminalRates, type Side } from "@/shared/lib/fx";
import { shieldQuote } from "@/shared/lib/hedge";
import { fmtMXN, fmtPct, fmtRate, fmtUSD } from "@/shared/lib/format";
import { NumberField, Segmented } from "@/shared/components/Field";
import { LineChart } from "@/shared/components/LineChart";
import { Tag } from "@/shared/components/Tag";

const DEMO_VOL = 0.12;
const PATHS = 4000;
const SEED = 19;

export function ShieldSimulator() {
  const [side, setSide] = useState<Side>("export");
  const [amountUsd, setAmountUsd] = useState(10000);
  const [agreedRate, setAgreedRate] = useState(19);
  const [days, setDays] = useState(60);
  const [premiumPct, setPremiumPct] = useState(1.5);

  const valid = [amountUsd, agreedRate, premiumPct].every((v) => Number.isFinite(v) && v >= 0) && amountUsd > 0 && agreedRate > 0;

  const sim = useMemo(() => {
    if (!valid) return null;
    const terminal = simulateTerminalRates({ spot: agreedRate, vol: DEMO_VOL, days, paths: PATHS, seed: SEED });
    const fan = simulateFan({ spot: agreedRate, vol: DEMO_VOL, days, steps: 12, paths: 1500, seed: SEED });
    const p5 = percentile(terminal, 0.05);
    const p50 = percentile(terminal, 0.5);
    const p95 = percentile(terminal, 0.95);
    const quote = shieldQuote({ side, amountUsd, agreedRate, premiumPct: premiumPct / 100 });
    const adverseRate = side === "export" ? p5 : p95;
    const lossNoShield = side === "export" ? (agreedRate - adverseRate) * amountUsd : (adverseRate - agreedRate) * amountUsd;
    return { fan, p5, p50, p95, quote, adverseRate, lossNoShield };
  }, [valid, side, amountUsd, agreedRate, days, premiumPct]);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,300px)_1fr]">
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()} aria-label="Parámetros del simulador FX Shield">
        <Segmented
          label="Tipo de operación"
          value={side}
          options={[
            { value: "export", label: "Exporto" },
            { value: "import", label: "Importo" },
          ]}
          onChange={setSide}
        />
        <NumberField id="sim-amt" label="Monto de la operación" suffix="USD" value={amountUsd} step={1000} min={1} onChange={setAmountUsd} />
        <NumberField id="sim-rate" label="Tipo de cambio pactado" suffix="MXN/USD" value={agreedRate} step={0.05} min={0.01} onChange={setAgreedRate} />
        <Segmented label="Plazo" value={days} options={[30, 60, 90].map((d) => ({ value: d, label: `${d} días` }))} onChange={setDays} />
        <NumberField id="sim-prem" label="Prima FX Shield" suffix="%" value={premiumPct} step={0.1} min={0} onChange={setPremiumPct} hint="Default 1.5 %. Configurable." />
        <p className="text-xs text-zinc-500">Volatilidad demostrativa: {fmtPct(DEMO_VOL, 0)} anual · {PATHS.toLocaleString("en-US")} trayectorias.</p>
        <Tag kind="Demostrativo" />
      </form>

      {!sim ? (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800 dark:bg-red-950/40 dark:text-red-200">
          Ingresa un monto, tipo de cambio y prima válidos.
        </p>
      ) : (
        <div className="min-w-0 space-y-6" aria-live="polite">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Valor en MXN hoy" value={fmtMXN(sim.quote.agreedMxn)} sub={`${fmtUSD(amountUsd)} × ${fmtRate(agreedRate)}`} />
            <Stat
              label={`Pérdida sin protección (escenario ${side === "export" ? "p5" : "p95"})`}
              value={fmtMXN(-Math.max(sim.lossNoShield, 0))}
              sub={`si el TC llega a ${fmtRate(sim.adverseRate)}`}
              tone="bad"
            />
            <Stat label="Prima FX Shield" value={fmtMXN(sim.quote.premiumMxn)} sub={`${fmtPct(premiumPct / 100)} del monto pactado`} />
            <Stat
              label={side === "export" ? "Recibes con FX Shield" : "Pagas con FX Shield"}
              value={fmtMXN(sim.quote.protectedMxn)}
              sub={side === "export" ? "monto pactado − prima" : "monto pactado + prima"}
              tone="good"
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full min-w-[480px] text-sm">
              <caption className="sr-only">Escenarios a vencimiento</caption>
              <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-900">
                <tr>
                  <th scope="col" className="px-3 py-2">Escenario a {days} días</th>
                  <th scope="col" className="px-3 py-2">Tipo de cambio</th>
                  <th scope="col" className="px-3 py-2">Sin protección</th>
                  <th scope="col" className="px-3 py-2">Con FX Shield</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {([
                  ["Percentil 5", sim.p5],
                  ["Percentil 50", sim.p50],
                  ["Percentil 95", sim.p95],
                ] as const).map(([label, rate]) => (
                  <tr key={label} className="border-t border-zinc-200 dark:border-zinc-800">
                    <th scope="row" className="px-3 py-2 text-left font-sans font-medium">{label}</th>
                    <td className="px-3 py-2">{fmtRate(rate)}</td>
                    <td className="px-3 py-2">{fmtMXN(rate * amountUsd)}</td>
                    <td className="px-3 py-2">{fmtMXN(sim.quote.protectedMxn)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <LineChart
            title="Abanico de escenarios del USD/MXN"
            description={`Percentiles 5, 50 y 95 del tipo de cambio desde hoy hasta el día ${days}, con volatilidad demostrativa de 12 % anual.`}
            bands={[{ label: "Rango p5–p95", color: "#19C37D", lower: sim.fan.map((f) => ({ x: f.day, y: f.p5 })), upper: sim.fan.map((f) => ({ x: f.day, y: f.p95 })) }]}
            series={[
              { label: "Mediana (p50)", color: "#0B3D2E", points: sim.fan.map((f) => ({ x: f.day, y: f.p50 })) },
              { label: "Tipo pactado (FX Shield)", color: "#C8A24A", dashed: true, points: sim.fan.map((f) => ({ x: f.day, y: agreedRate })) },
            ]}
            xFormat={(x) => `día ${Math.round(x)}`}
            yFormat={(y) => y.toFixed(2)}
            xLabel="Días hasta el cobro"
          />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "good" | "bad" }) {
  const color = tone === "good" ? "text-emerald-700 dark:text-pm-accent" : tone === "bad" ? "text-red-700 dark:text-red-400" : "";
  return (
    <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`mt-1 font-mono text-lg font-semibold ${color}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}
