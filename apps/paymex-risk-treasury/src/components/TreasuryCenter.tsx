"use client";

import { useState } from "react";
import { DEMO_CASE, DEMO_FLOWS, SIM_LABEL } from "@/shared/lib/fxcenter/case";
import { netExposure, spotOf, volOf, foreignRate } from "@/shared/lib/fxcenter/engine";
import { buildCommitteeReport } from "@/shared/lib/fxcenter/report";
import { checkLimits } from "@/shared/lib/fxcenter/approval";
import { fmtMXN, fmtPct } from "@/shared/lib/format";
import { FxTopBar } from "@/shared/components/fx/FxTopBar";
import { PhoneFrame } from "@/shared/components/fx/PhoneFrame";
import { ScenarioFan } from "@/shared/components/fx/ScenarioFan";
import { StrategyTable } from "@/shared/components/fx/StrategyTable";
import { ExposureCard } from "@/shared/components/fx/ExposureCard";
import { DecisionPanel } from "@/shared/components/fx/DecisionPanel";
import { DataGate, DataStatePicker, type DataState } from "@/shared/components/fx/DataState";
import { Term } from "@/shared/components/fx/Term";
import { downloadText, useFxCenter } from "@/shared/components/fx/useFxCenter";
import { ApprovalFlow } from "./ApprovalFlow";
import { Compliance } from "./Compliance";
import { IncentiveLab } from "./IncentiveLab";

/** Supuesto demo: el lote se vende con 30 % de margen bruto calculado al tipo de presupuesto. */
const PLANNED_GROSS_MARGIN = 0.3;
const SCEN = [["favorable", "Favorable"], ["central", "Central"], ["adverse", "Adverso"]] as const;

/** Link B: vista consolidada para tesorería, CFO, jurídico y auditoría. */
export function TreasuryCenter() {
  const center = useFxCenter();
  const [state, setState] = useState<DataState>("simulacion");
  const { analysis, premium, input } = center;
  const buckets = netExposure(DEMO_FLOWS);
  const mxnOf = (c: "CNY" | "USD", v: number) => v * spotOf(c, input.market);
  const consolidated = buckets.reduce((a, b) => a + mxnOf(b.currency, b.net), 0);
  const currencyMxn = { CNY: Math.abs(buckets.filter((b) => b.currency === "CNY").reduce((a, b) => a + mxnOf("CNY", b.net), 0)), USD: Math.abs(buckets.filter((b) => b.currency === "USD").reduce((a, b) => a + mxnOf("USD", b.net), 0)) };
  const grossMxn = DEMO_FLOWS.reduce((a, f) => a + mxnOf(f.currency, f.amount), 0);
  const limits = analysis ? checkLimits({ operationMxn: analysis.exposureMxn, clientMxn: grossMxn, currencyMxn, counterpartyMxn: null }) : [];
  const revenue = (input.amount * input.budgetRate) / (1 - PLANNED_GROSS_MARGIN);
  const report = () => analysis && premium && downloadText("reporte-comite-paymex.md", buildCommitteeReport(analysis, premium, center.approval, limits));

  return (
    <section id="centro" aria-labelledby="centro-title" className="bg-[#070B14] text-zinc-100">
      <FxTopBar module="Centro de Riesgo Cambiario" current="B" profile="Tesorería (demo)" permissions="analiza, prepara y firma; no ejecuta" />
      <div className="mx-auto grid max-w-[1800px] gap-8 px-4 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(340px,30%)] lg:px-8">
        <div className="min-w-0 space-y-8">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wide text-sky-300">Tesorería y cumplimiento — B</p>
              <h2 id="centro-title" className="mt-1 text-3xl font-bold">Exposición consolidada México–China</h2>
              <p className="mt-1 text-sm text-zinc-400">{DEMO_CASE.company} · {SIM_LABEL}</p>
            </div>
            <DataStatePicker value={state} onChange={setState} />
          </header>
          <DataGate state={state}>
            {analysis && premium && (
              <div className="space-y-8">
                <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    ["Posición neta consolidada", fmtMXN(consolidated), "cobros − pagos, 90 días"],
                    [<Term key="es" k="es">ES 95 % operación P1</Term>, fmtMXN(analysis.tail.es95), `VaR 95 % ${fmtMXN(analysis.tail.var95)}`],
                    ["Desviación vs. presupuesto (central)", fmtMXN(analysis.scenarios.central.vsBudgetMxn), `presupuesto ${input.budgetRate} MXN/${input.currency}`],
                    ["Prima indicativa vs. tope", fmtMXN(premium.totalMxn), `tope ${fmtMXN(DEMO_CASE.maxHedgeCostMxn)} · ${premium.totalMxn > DEMO_CASE.maxHedgeCostMxn ? "excede" : "dentro"}`],
                  ].map(([k, v, s], i) => (
                    <div key={i} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                      <dt className="text-xs text-zinc-400">{k}</dt>
                      <dd className="mt-1 font-mono text-xl">{v}</dd>
                      <dd className="text-[11px] text-zinc-500">{s}</dd>
                    </div>
                  ))}
                </dl>

                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">Calendario 30 / 60 / 90 días</h3>
                  <div className="overflow-x-auto rounded-2xl border border-white/10">
                    <table className="w-full min-w-[640px] text-right text-xs">
                      <thead className="bg-white/[0.04] text-[11px] uppercase text-zinc-400">
                        <tr><th scope="col" className="px-3 py-2 text-left">Divisa · plazo</th><th scope="col" className="px-3 py-2">Pagos</th><th scope="col" className="px-3 py-2">Cobros</th><th scope="col" className="px-3 py-2">Neto</th><th scope="col" className="px-3 py-2">Neto contractual</th><th scope="col" className="px-3 py-2">Neto en MXN</th></tr>
                      </thead>
                      <tbody className="font-mono">
                        {buckets.map((b) => (
                          <tr key={`${b.currency}-${b.bucket}`} className="border-t border-white/5">
                            <th scope="row" className="px-3 py-2 text-left font-sans font-medium">{b.currency} · {b.bucket - 29}–{b.bucket} d</th>
                            <td className="px-3 py-2">{b.pagos.toLocaleString("es-MX")}</td>
                            <td className="px-3 py-2">{b.cobros.toLocaleString("es-MX")}</td>
                            <td className={`px-3 py-2 ${b.net < 0 ? "text-amber-300" : ""}`}>{b.net.toLocaleString("es-MX")}</td>
                            <td className="px-3 py-2">{b.netContractual.toLocaleString("es-MX")}</td>
                            <td className="px-3 py-2">{fmtMXN(mxnOf(b.currency, b.net))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-[11px] text-zinc-400">El cobro C1 (OC-88) está sin firmar: cuenta como probable, no como compensación cierta.</p>
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3">
                    <ScenarioFan pair={`${input.currency}/MXN`} unit={`MXN por ${input.currency}`} spot={analysis.reference} vol={volOf(input.currency, input.market)} drift={input.market.rMxn - foreignRate(input.currency, input.market)} budget={input.budgetRate} />
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-white/10">
                    <table className="w-full min-w-[420px] text-right text-xs">
                      <caption className="px-3 py-2 text-left text-[11px] text-zinc-400">Impacto sin cobertura en P1. Margen supuesto {fmtPct(PLANNED_GROSS_MARGIN, 0)} al tipo de presupuesto.</caption>
                      <thead className="bg-white/[0.04] text-[11px] uppercase text-zinc-400"><tr><th scope="col" className="px-3 py-2 text-left">Escenario</th><th scope="col" className="px-3 py-2">Caja al vencer</th><th scope="col" className="px-3 py-2">COGS vs. ppto.</th><th scope="col" className="px-3 py-2">Margen bruto</th></tr></thead>
                      <tbody className="font-mono">
                        {SCEN.map(([k, label]) => {
                          const p = analysis.scenarios[k];
                          const margin = (revenue - p.valueMxn) / revenue;
                          return (
                            <tr key={k} className="border-t border-white/5">
                              <th scope="row" className="px-3 py-2 text-left font-sans font-medium">{label}</th>
                              <td className="px-3 py-2">{fmtMXN(p.valueMxn)}</td>
                              <td className="px-3 py-2">{fmtMXN(-p.vsBudgetMxn)}</td>
                              <td className="px-3 py-2">{fmtPct(margin)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <p className="px-3 pb-3 text-[11px] text-zinc-400">Capital de trabajo: la caja del escenario adverso exige {fmtMXN(analysis.scenarios.adverse.valueMxn - analysis.exposureMxn)} más que hoy en la fecha de pago.</p>
                  </div>
                </div>

                <div id="centro-comparar" className="scroll-mt-24 space-y-2">
                  <h3 className="text-lg font-semibold">Comparador de alternativas</h3>
                  <StrategyTable strategies={analysis.strategies} side={input.side} />
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 p-4">
                    <h3 className="font-semibold"><Term k="premium">Desglose de la prima indicativa</Term></h3>
                    <ul className="mt-2 space-y-1.5 text-xs">
                      {premium.components.map((c) => (
                        <li key={c.id} className="flex justify-between gap-3 border-b border-white/5 pb-1.5">
                          <span>{c.label}<span className="block text-[11px] text-zinc-500">Requiere: {c.needs}</span></span>
                          <span className="font-mono">{fmtMXN(c.mxn)}</span>
                        </li>
                      ))}
                      <li className="flex justify-between font-semibold"><span>Total no vinculante</span><span className="font-mono">{fmtMXN(premium.totalMxn)} ({fmtPct(premium.pctOfExposure, 2)})</span></li>
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-white/10 p-4">
                    <h3 className="font-semibold">Límites</h3>
                    <ul className="mt-2 space-y-2 text-xs">
                      {limits.map((l) => (
                        <li key={l.id}>
                          <p className="flex justify-between"><span>{l.label}</span><span className={l.status === "excedido" ? "text-red-300" : l.status === "pendiente" ? "text-amber-300" : "text-emerald-300"}>{l.status}</span></p>
                          <span className="mt-1 block h-1.5 rounded-full bg-white/10"><span className={`block h-1.5 rounded-full ${l.status === "excedido" ? "bg-red-400" : "bg-sky-400"}`} style={{ width: `${Math.min(100, (l.usedMxn / l.limitMxn) * 100)}%` }} /></span>
                          <span className="font-mono text-[11px] text-zinc-500">{l.status === "pendiente" ? "sin contraparte verificada" : `${fmtMXN(l.usedMxn)} de ${fmtMXN(l.limitMxn)}`}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <DecisionPanel center={center} onSimulate={() => document.getElementById("centro")?.scrollIntoView({ behavior: "smooth" })} onCompare={() => document.getElementById("centro-comparar")?.scrollIntoView({ behavior: "smooth" })} onReport={report} />
                <ApprovalFlow center={center} />
                <Compliance approval={center.approval} onDownloadReport={report} onDownloadAudit={() => downloadText("bitacora-auditoria-paymex.json", JSON.stringify(center.approval.log, null, 2), "application/json")} />
                <IncentiveLab />
              </div>
            )}
          </DataGate>
        </div>

        <aside aria-label="Vista ejecutiva móvil" className="lg:sticky lg:top-6 lg:self-start">
          <PhoneFrame title="Vista ejecutiva para el CFO">
            {analysis && premium ? (
              <div className="space-y-3 text-sm">
                <p className="text-xs text-zinc-400">Resumen de hoy · 3 decisiones pendientes</p>
                <ExposureCard analysis={analysis} status={center.approval.status} compact />
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-white/5 p-2"><dt className="text-zinc-400">Neto 90 d</dt><dd className="font-mono">{fmtMXN(consolidated)}</dd></div>
                  <div className="rounded-xl bg-white/5 p-2"><dt className="text-zinc-400">ES 95 %</dt><dd className="font-mono">{fmtMXN(analysis.tail.es95)}</dd></div>
                  <div className="rounded-xl bg-white/5 p-2"><dt className="text-zinc-400">vs. presupuesto</dt><dd className="font-mono">{fmtMXN(analysis.scenarios.central.vsBudgetMxn)}</dd></div>
                  <div className="rounded-xl bg-white/5 p-2"><dt className="text-zinc-400">Límites</dt><dd>{limits.filter((l) => l.status !== "dentro").length} por revisar</dd></div>
                </dl>
                <ul className="space-y-1 text-xs">
                  <li className="rounded-lg border border-amber-400/40 p-2">Firma pendiente: {["tesoreria", "cfo"].filter((r) => !center.approval.approvals.some((a) => a.role === r)).join(" y ") || "ninguna"}</li>
                  <li className="rounded-lg border border-amber-400/40 p-2">Revisión legal: {center.approval.legalReviewed ? "registrada" : "pendiente"}</li>
                  <li className="rounded-lg border border-amber-400/40 p-2">Contraparte: sin integración verificada</li>
                </ul>
                <button type="button" onClick={report} className="w-full rounded-full bg-sky-400 px-4 py-2 text-xs font-semibold text-[#070B14]">Descargar reporte de comité</button>
                <p className="text-center font-mono text-[10px] text-amber-300">{SIM_LABEL}</p>
              </div>
            ) : <p className="text-xs text-zinc-400">Sin datos.</p>}
          </PhoneFrame>
        </aside>
      </div>
    </section>
  );
}
