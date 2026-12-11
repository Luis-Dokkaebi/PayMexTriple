"use client";

import { useState } from "react";
import { DEMO_MARKET } from "@/shared/lib/fxcenter/case";
import { crossRate, crossVol, triangularCheck, MC_PATHS, MC_SEED } from "@/shared/lib/fxcenter/engine";
import { backtestVar } from "@/shared/lib/backtest";
import { fmtMXN, fmtPct } from "@/shared/lib/format";
import { ScenarioFan } from "@/shared/components/fx/ScenarioFan";
import { StrategyTable } from "@/shared/components/fx/StrategyTable";
import { DecisionPanel } from "@/shared/components/fx/DecisionPanel";
import { Term } from "@/shared/components/fx/Term";
import { downloadText, type FxCenter } from "@/shared/components/fx/useFxCenter";
import { buildCommitteeReport } from "@/shared/lib/fxcenter/report";

const m = DEMO_MARKET;
const PAIRS = [
  { pair: "USD/MXN", unit: "MXN por USD", spot: m.usdMxn, vol: m.volUsdMxn, drift: m.rMxn - m.rUsd },
  { pair: "CNY/MXN", unit: "MXN por CNY", spot: crossRate(m.usdMxn, m.usdCny), vol: crossVol(m.volUsdMxn, m.volUsdCny, m.rho), drift: m.rMxn - m.rCny },
  { pair: "USD/CNY", unit: "CNY por USD", spot: m.usdCny, vol: m.volUsdCny, drift: m.rCny - m.rUsd },
] as const;

const MODELS = [
  { id: "v1.0", desc: "GBM bivariado correlacionado (ρ = 0.25) + paridad cubierta de tasas", state: "versión aprobada", rho: m.rho },
  { id: "v0.9", desc: "GBM sin correlación (ρ = 0): versión anterior", state: "retirado", rho: 0 },
  { id: "v1.1-c", desc: "Cambio de régimen (Markov) sobre volatilidad", state: "candidato · sin validar", rho: null },
] as const;

const RISKS = [
  ["Modelo", "La distribución log-normal subestima colas y saltos (p. ej., cambios de política cambiaria en China).", "ES además de VaR, estrés manual, candidato de régimen en evaluación."],
  ["Datos", "Sin fuente de mercado conectada: todos los insumos son supuestos.", "AG-01 marca la frescura; el estado «dato vencido» bloquea la lectura."],
  ["Liquidez", "CNY/MXN directo es poco líquido; los precios reales se forman vía USD.", "Cotizar por las dos patas y comparar con el cruce."],
  ["Base", "Cubrir CNY con un futuro USD/MXN deja el movimiento USD/CNY abierto.", "Se muestra el riesgo residual de cada alternativa."],
  ["Contraparte", "Un forward OTC depende de que la contraparte cumpla.", "Límite por contraparte y PD × LGD × exposición esperada en la prima."],
  ["Operativo y ciber", "Errores de captura, suplantación de proveedor, cambios de cuenta.", "Doble autorización, bitácora y verificación documental."],
] as const;

/** Segundo panel de A: método, validación y gobierno de modelo. */
export function QuantGovernance({ center }: { center: FxCenter }) {
  const [pairIdx, setPairIdx] = useState(1);
  const [log, setLog] = useState<string[]>([]);
  const a = center.analysis!;
  const premium = center.premium!;
  const active = MODELS.find((x) => x.rho === center.input.market.rho)?.id ?? "v1.0";
  const cross = crossRate(m.usdMxn, m.usdCny);
  const ok = triangularCheck({ usdMxn: m.usdMxn, usdCny: m.usdCny, cnyMxn: cross });
  const bad = triangularCheck({ usdMxn: m.usdMxn, usdCny: m.usdCny, cnyMxn: cross * 1.003 });
  const notional = a.exposureMxn;
  const bt = [
    { label: "Vol. realizada = modelo", r: backtestVar({ modelVol: a.vol, realizedVol: a.vol, days: 250, notional, seed: 7 }) },
    { label: "Vol. realizada 40 % mayor", r: backtestVar({ modelVol: a.vol, realizedVol: a.vol * 1.4, days: 250, notional, seed: 7 }) },
  ];
  const p = PAIRS[pairIdx];

  function activate(id: string, rho: number) {
    center.setInput({ market: { ...center.input.market, rho } });
    setLog((l) => [...l, `${new Date().toLocaleTimeString("es-MX")} · modelo ${id} activado por persona (demo) · requiere visto bueno del comité de modelos`]);
  }

  return (
    <div className="mx-auto max-w-[1920px] space-y-8 px-4 pb-16 lg:px-8">
      <div className="grid gap-6 xl:grid-cols-2">
        <article className="space-y-3 rounded-2xl border border-white/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Escenario del modelo por par</h3>
            <div role="tablist" aria-label="Par de divisas" className="flex gap-1">
              {PAIRS.map((x, i) => (
                <button key={x.pair} role="tab" type="button" aria-selected={i === pairIdx} onClick={() => setPairIdx(i)} className={`rounded-full px-3 py-1 text-xs ${i === pairIdx ? "bg-sky-400 text-[#070B14]" : "border border-white/15"}`}>{x.pair}</button>
              ))}
            </div>
          </div>
          <ScenarioFan pair={p.pair} unit={p.unit} spot={p.spot} vol={p.vol} drift={p.drift} />
        </article>
        <article className="space-y-3 rounded-2xl border border-white/10 p-4 text-sm">
          <h3 className="font-semibold">Coherencia triangular y <Term k="correlation">correlación</Term></h3>
          <p className="font-mono text-xs">CNY/MXN = USD/MXN ÷ USD/CNY = {m.usdMxn} ÷ {m.usdCny} = {cross.toFixed(6)}</p>
          <ul className="space-y-1 text-xs">
            <li className="text-emerald-300">Cruce implícito: desviación {ok.deviationBps.toFixed(1)} pb · coherente</li>
            <li className="text-amber-300">Dato capturado con error (+0.3 %): desviación {bad.deviationBps.toFixed(1)} pb · {bad.consistent ? "coherente" : "AG-04 lo bloquea"}</li>
          </ul>
          <p className="font-mono text-xs">σ<sub>CNY/MXN</sub>² = σ₁² + σ₂² − 2ρσ₁σ₂ → √({m.volUsdMxn}² + {m.volUsdCny}² − 2·{center.input.market.rho}·{m.volUsdMxn}·{m.volUsdCny}) = {fmtPct(a.vol, 2)}</p>
          <p className="text-xs text-zinc-400">Monte Carlo: {MC_PATHS.toLocaleString("es-MX")} trayectorias, semilla {MC_SEED}, GBM bivariado con Cholesky; CNY/MXN se deriva como cociente. Reproducible: misma semilla, mismas cifras.</p>
          <p className="text-xs text-zinc-400"><Term k="var">VaR</Term> {fmtMXN(a.tail.var95)} · <Term k="es">ES</Term> {fmtMXN(a.tail.es95)} a {a.input.dueDays} días. El VaR no es la pérdida máxima; con colas pesadas el ES real puede ser mayor.</p>
        </article>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <article className="rounded-2xl border border-white/10 p-4">
          <h3 className="font-semibold">Backtesting sintético · no validado</h3>
          <p className="mt-1 text-xs text-zinc-400">250 días simulados de VaR/ES 95 % diario. Prueba que el código detecta un modelo que subestima la volatilidad; no valida el modelo con datos reales.</p>
          <table className="mt-2 w-full text-left text-xs">
            <thead className="text-[11px] uppercase text-zinc-400"><tr><th scope="col" className="py-1">Caso</th><th scope="col">Excepciones</th><th scope="col">Kupiec LR</th><th scope="col">Z2</th><th scope="col">Veredicto</th></tr></thead>
            <tbody className="font-mono">
              {bt.map(({ label, r }) => (
                <tr key={label} className="border-t border-white/5">
                  <th scope="row" className="py-1.5 font-sans font-medium">{label}</th>
                  <td>{r.kupiec.exceptions} / {r.kupiec.expected.toFixed(1)}</td>
                  <td>{r.kupiec.lr.toFixed(2)}</td>
                  <td>{r.z2.toFixed(2)}</td>
                  <td className={r.kupiec.reject || r.z2Reject ? "text-amber-300" : "text-emerald-300"}>{r.kupiec.reject || r.z2Reject ? "rechazar" : "no rechazar"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
        <article className="rounded-2xl border border-white/10 p-4">
          <h3 className="font-semibold">Registro de modelos y reversión</h3>
          <ul className="mt-2 space-y-2 text-xs">
            {MODELS.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 p-2">
                <span><span className="font-mono">{x.id}</span> · {x.desc} <span className="block text-zinc-500">{x.id === active ? "en uso en esta vista" : x.state}</span></span>
                {x.rho !== null && x.id !== active && <button type="button" onClick={() => activate(x.id, x.rho)} className="rounded-md border border-white/15 px-2 py-1">{x.id === "v0.9" ? "Revertir a v0.9" : "Restaurar v1.0"}</button>}
                {x.rho === null && <span className="text-amber-300">No promovible sin validación</span>}
              </li>
            ))}
          </ul>
          {log.length > 0 && <ol aria-live="polite" className="mt-2 space-y-0.5 font-mono text-[11px] text-zinc-400">{log.map((l) => <li key={l}>{l}</li>)}</ol>}
        </article>
      </div>

      <article className="space-y-2">
        <h3 className="text-lg font-semibold">Sin cobertura frente a alternativas</h3>
        <StrategyTable strategies={a.strategies} side={a.input.side} />
      </article>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr_minmax(320px,0.8fr)]">
        <article className="rounded-2xl border border-white/10 p-4">
          <h3 className="font-semibold">Metodología de prima indicativa</h3>
          <p className="mt-1 font-mono text-[11px] text-zinc-400">prima = espejo + carga de modelo + contraparte + gastos + margen</p>
          <ul className="mt-2 space-y-1 text-xs">
            {premium.components.map((c) => <li key={c.id} className="flex justify-between gap-2"><span>{c.label}</span><span className="font-mono">{fmtMXN(c.mxn)}</span></li>)}
            <li className="flex justify-between border-t border-white/10 pt-1 font-semibold"><span>Total no vinculante</span><span className="font-mono">{fmtMXN(premium.totalMxn)}</span></li>
          </ul>
        </article>
        <article className="rounded-2xl border border-white/10 p-4">
          <h3 className="font-semibold">Taxonomía de riesgos</h3>
          <dl className="mt-2 space-y-1.5 text-xs">
            {RISKS.map(([k, d, mit]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="text-zinc-300">{d} <span className="text-zinc-500">Mitigación: {mit}</span></dd></div>)}
          </dl>
        </article>
        <DecisionPanel
          center={center}
          onSimulate={() => document.getElementById("centro")?.scrollIntoView({ behavior: "smooth" })}
          onCompare={() => document.getElementById("centro")?.scrollIntoView({ behavior: "smooth" })}
          onReport={() => downloadText("reporte-cuantitativo-paymex.md", buildCommitteeReport(a, premium, center.approval, []))}
        />
      </div>
    </div>
  );
}
