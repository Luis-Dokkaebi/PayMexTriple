"use client";

import { useMemo, useState } from "react";
import sourcing from "@/data/demo/sourcing.json";
import type { Category, CategoryKey } from "@/lib/agents/intent";
import { checkAction, type ActionKind } from "@/lib/governance/policies";
import { christmasCheck, grossMargin, landedCost, type FreightMode } from "@/lib/trade/landed";
import { HedgeCalculator } from "@/shared/components/HedgeCalculator";
import { Tag } from "@/shared/components/Tag";
import { fmtMXN, fmtPct, fmtUSD } from "@/shared/lib/format";

const FREIGHT = sourcing.freight as FreightMode[];

export interface TradeResultsProps {
  intent: string;
  categoryKey: CategoryKey;
  category: Category;
  qty: number;
  location: string;
  stage: number;
  killSwitch: boolean;
}

function Panel({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`panel-${n}`} className="anim-fade-up rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`panel-${n}`} className="text-lg font-semibold">
          <span className="mr-2 font-mono text-sm text-zinc-500">{n}</span>
          {title}
        </h3>
        <Tag kind="Demostrativo" />
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function TradeResults({ intent, categoryKey, category, qty, location, stage, killSwitch }: TradeResultsProps) {
  const unitBase = sourcing.unitUsdByCategory[categoryKey];
  const suppliers = useMemo(
    () =>
      sourcing.suppliers.map((s) => {
        const unitUsd = +(unitBase * s.priceFactor).toFixed(2);
        const sea = landedCost({ unitUsd, qty: Math.max(qty, s.moq), kgPerUnit: category.kgPerUnit, freight: FREIGHT[0], tariffPct: category.tariffPct, fxRate: sourcing.fxRate });
        return { ...s, unitUsd, perUnitSea: sea.perUnitMxn, margin: grossMargin(category.retailMxn, sea.perUnitMxn) };
      }),
    [unitBase, qty, category],
  );
  const best = suppliers.filter((s) => s.quality >= 3).reduce((a, b) => (b.margin > a.margin ? b : a));
  const [supplierId, setSupplierId] = useState(best.id);
  const [modeId, setModeId] = useState<FreightMode["id"]>("maritimo");
  const [log, setLog] = useState<string[]>([]);
  const [pending, setPending] = useState<ActionKind | null>(null);

  const supplier = suppliers.find((s) => s.id === supplierId) ?? best;
  const orderQty = Math.max(qty, supplier.moq);
  const costs = FREIGHT.map((f) => ({ mode: f, cost: landedCost({ unitUsd: supplier.unitUsd, qty: orderQty, kgPerUnit: category.kgPerUnit, freight: f, tariffPct: category.tariffPct, fxRate: sourcing.fxRate }) }));
  const chosen = costs.find((c) => c.mode.id === modeId) ?? costs[0];
  const margin = grossMargin(category.retailMxn, chosen.cost.perUnitMxn);
  const xmas = christmasCheck(new Date(), supplier.leadDays, chosen.mode.transitDays);
  const usdPayable = Math.round(chosen.cost.goodsUsd + chosen.cost.freightUsd);

  function act(action: ActionKind, label: string, approved = false) {
    const d = checkAction(action, { killSwitch, humanApproved: approved });
    if (d.requiresHumanApproval && !approved && !d.allowed && !killSwitch) {
      setPending(action);
      return;
    }
    setPending(null);
    const suffix = d.requiresHumanApproval && d.allowed ? " En esta demo no se mueve dinero." : "";
    setLog((l) => [`${label}: ${d.reason}${suffix}`, ...l].slice(0, 6));
  }

  return (
    <div className="space-y-5">
      {stage >= 1 && (
        <Panel n={2} title={`Oportunidades para «${intent}» · Orquestador A`}>
          <ul className="grid gap-4 md:grid-cols-3">
            {category.opportunities.map((o, i) => (
              <li key={o.name} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                <ProductArt index={i} />
                <p className="mt-3 font-semibold">{o.name}</p>
                <p className="font-mono text-xs text-zinc-500">Puntaje de tendencia {o.score}/100</p>
                <dl className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
                  {Object.entries(o.signals).map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="capitalize text-zinc-500">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-3 rounded-lg bg-zinc-50 p-2 text-xs dark:bg-zinc-950">
                  <p className="font-semibold">Evidencia</p>
                  <p>Video · Creador demostrativo {i + 1} · 2026-11-{18 - i * 3}</p>
                  <p className="font-mono text-zinc-500">enlace: ejemplo.demo/evidencia/{categoryKey}-{i + 1}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {stage >= 2 && (
        <Panel n={3} title="Quién lo fabrica · Orquestador B">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="text-left text-xs uppercase text-zinc-500">
                <tr>
                  <th scope="col" className="py-2">Elegir</th>
                  <th scope="col">País</th>
                  <th scope="col">Precio unitario</th>
                  <th scope="col">MOQ</th>
                  <th scope="col">Calidad</th>
                  <th scope="col">Fabricación</th>
                  <th scope="col">Margen (marítimo)</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s) => (
                  <tr key={s.id} className="border-t border-zinc-200 dark:border-zinc-800">
                    <td className="py-2">
                      <input type="radio" name="supplier" aria-label={`Elegir ${s.country}`} checked={s.id === supplierId} onChange={() => setSupplierId(s.id)} className="accent-pm-deep" />
                    </td>
                    <td>{s.country} <span className="text-xs text-zinc-500">({s.region})</span>{s.id === best.id && <span className="ml-2 text-xs font-semibold text-pm-deep dark:text-pm-accent">recomendado</span>}</td>
                    <td className="font-mono">{fmtUSD(s.unitUsd, 2)}</td>
                    <td className="font-mono">{s.moq}</td>
                    <td aria-label={`${s.quality} de 5`}>{"★".repeat(s.quality)}<span className="text-zinc-300 dark:text-zinc-700">{"★".repeat(5 - s.quality)}</span></td>
                    <td className="font-mono">{s.leadDays} días</td>
                    <td className="font-mono">{fmtPct(s.margin)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {stage >= 3 && (
        <Panel n={4} title={`Cuánto cuesta recibirlo${location ? ` en ${location}` : " en México"}`}>
          <div className="grid gap-4 md:grid-cols-2">
            {costs.map(({ mode, cost }) => (
              <button
                key={mode.id}
                type="button"
                aria-pressed={mode.id === modeId}
                onClick={() => setModeId(mode.id)}
                className={`rounded-xl border-2 p-4 text-left ${mode.id === modeId ? "border-pm-accent" : "border-zinc-200 dark:border-zinc-800"}`}
              >
                <p className="font-semibold">{mode.label} · {mode.transitDays} días</p>
                <dl className="mt-2 grid grid-cols-2 gap-y-1 font-mono text-xs">
                  <dt className="font-sans text-zinc-500">Mercancía</dt><dd>{fmtUSD(cost.goodsUsd)}</dd>
                  <dt className="font-sans text-zinc-500">Flete</dt><dd>{fmtUSD(cost.freightUsd)}</dd>
                  <dt className="font-sans text-zinc-500">Arancel ({fmtPct(category.tariffPct, 0)})</dt><dd>{fmtMXN(cost.tariffMxn)}</dd>
                  <dt className="font-sans text-zinc-500">DTA + agente aduanal</dt><dd>{fmtMXN(cost.dtaMxn + cost.brokerMxn)}</dd>
                  <dt className="font-sans text-zinc-500">IVA importación (acreditable)</dt><dd>{fmtMXN(cost.ivaMxn)}</dd>
                  <dt className="font-sans font-semibold">Costo puesto total</dt><dd className="font-semibold">{fmtMXN(cost.totalMxn)}</dd>
                  <dt className="font-sans font-semibold">Por unidad</dt><dd className="font-semibold">{fmtMXN(cost.perUnitMxn, 2)}</dd>
                </dl>
                <p className="mt-2 text-xs text-zinc-500">Riesgo: {mode.risk}</p>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-zinc-500">{orderQty} unidades · TC demostrativo {sourcing.fxRate.toFixed(2)} MXN/USD · aranceles por validar con fracción arancelaria real.</p>
        </Panel>
      )}

      {stage >= 4 && (
        <Panel n={5} title="Decisión comercial">
          <div className="grid gap-4 md:grid-cols-3">
            <Kpi label="Producto + proveedor" value={`${category.opportunities[0].name} · ${supplier.country}`} />
            <Kpi label="Costo total puesto" value={fmtMXN(chosen.cost.totalMxn)} />
            <Kpi label="Plazo total" value={`${supplier.leadDays + chosen.mode.transitDays} días`} />
            <Kpi label="Precio de venta sugerido" value={fmtMXN(category.retailMxn)} />
            <Kpi label="Margen bruto potencial" value={fmtPct(margin)} tone={margin > 0.3 ? "good" : "bad"} />
            <Kpi label="Riesgos" value={`${chosen.mode.risk}; tipo de cambio; demanda`} />
          </div>
          <div className={`mt-4 rounded-xl p-4 text-sm ${xmas.onTime ? "bg-emerald-50 dark:bg-emerald-950/40" : "bg-amber-50 dark:bg-amber-950/30"}`}>
            <p className="font-semibold">Simulación: pedido para Navidad</p>
            <p>
              Si ordenas hoy, llega el {xmas.arrival.toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })}.{" "}
              {xmas.onTime
                ? "Llega antes del 15 de diciembre: a tiempo para Navidad."
                : `No llega para esta Navidad. Para Navidad ${xmas.targetYear}, ordena a más tardar el ${xmas.orderBy.toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })}${modeId === "maritimo" ? " (o prueba aéreo)" : ""}.`}
            </p>
          </div>
        </Panel>
      )}

      {stage >= 5 && (
        <Panel n={6} title="Pay Mex Risk se activa solo">
          <p className="mb-4 rounded-xl bg-pm-deep p-4 text-pm-paper">
            El pago al proveedor es en USD a 60 días. Tu exposición cambiaria es de <strong className="font-mono">{fmtUSD(usdPayable)}</strong>{" "}
            (≈ {fmtMXN(usdPayable * sourcing.fxRate)}). Abajo: cuánto cuesta protegerla. Pueden asumirla: bancos o intermediarios autorizados
            (tipo de contraparte, sin acuerdos firmados).
          </p>
          <HedgeCalculator key={usdPayable} compact idPrefix="c-risk" initial={{ side: "import", amountUsd: usdPayable, days: 60, spot: sourcing.fxRate, strike: sourcing.fxRate }} />
        </Panel>
      )}

      {stage >= 6 && (
        <Panel n={7} title="Acciones">
          <div className="flex flex-wrap gap-2">
            <ActionBtn onClick={() => act("save", "Guardar")} disabled={killSwitch}>Guardar</ActionBtn>
            <ActionBtn onClick={() => act("request_quote", "Cotizar")} disabled={killSwitch}>Cotizar</ActionBtn>
            <ActionBtn onClick={() => act("add_to_cart", "Añadir al carrito")} disabled={killSwitch}>Añadir al carrito</ActionBtn>
            <ActionBtn onClick={() => act("pay_supplier", "Pagar anticipo al proveedor")} disabled={killSwitch} money>Pagar anticipo al proveedor</ActionBtn>
            <ActionBtn onClick={() => act("contract_hedge", "Contratar cobertura")} disabled={killSwitch} money>Contratar cobertura</ActionBtn>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            {["Shopify", "WooCommerce", "Magento"].map((p) => (
              <button key={p} type="button" disabled className="cursor-not-allowed rounded-lg border border-dashed border-zinc-300 px-3 py-1.5 text-zinc-500 dark:border-zinc-700">
                Conectar con {p}
              </button>
            ))}
            <Tag kind="Próximamente" />
          </div>
          {pending && (
            <div role="alertdialog" aria-label="Aprobación humana requerida" className="mt-4 rounded-xl border-2 border-pm-gold p-4">
              <p className="font-semibold">Aprobación humana requerida</p>
              <p className="mt-1 text-sm">Ningún agente mueve dinero. Una persona debe aprobar y la ejecuta una entidad autorizada.</p>
              <div className="mt-3 flex gap-2">
                <ActionBtn onClick={() => act(pending, pending === "pay_supplier" ? "Pagar anticipo al proveedor" : "Contratar cobertura", true)}>Apruebo (persona)</ActionBtn>
                <button type="button" onClick={() => setPending(null)} className="rounded-lg px-3 py-2 text-sm underline">Cancelar</button>
              </div>
            </div>
          )}
          {log.length > 0 && (
            <ol className="mt-4 space-y-1 font-mono text-xs" aria-label="Bitácora de auditoría">
              {log.map((l, i) => <li key={`${i}-${l}`}>› {l}</li>)}
            </ol>
          )}
        </Panel>
      )}
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  const color = tone === "good" ? "text-emerald-700 dark:text-pm-accent" : tone === "bad" ? "text-red-600" : "";
  return (
    <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`mt-1 font-semibold ${color}`}>{value}</p>
    </div>
  );
}

function ActionBtn({ children, onClick, disabled, money }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; money?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-40 ${money ? "border-2 border-pm-gold" : "bg-pm-deep text-white dark:bg-pm-accent dark:text-pm-ink"}`}
    >
      {children}
      {money && <span className="ml-1 text-xs font-normal">(requiere aprobación)</span>}
    </button>
  );
}

const ART_COLORS = ["#19C37D", "#C8A24A", "#6B4EFF"];

/** Ilustración propia (no foto de terceros). */
function ProductArt({ index }: { index: number }) {
  const c = ART_COLORS[index % ART_COLORS.length];
  return (
    <svg viewBox="0 0 200 110" className="h-auto w-full rounded-lg bg-zinc-100 dark:bg-zinc-800" aria-hidden>
      <circle cx="160" cy="25" r="40" fill={c} opacity=".2" />
      <rect x="40" y="30" width="70" height="60" rx="12" fill={c} opacity=".85" />
      <rect x="95" y="62" width="60" height="28" rx="10" fill={c} opacity=".55" />
      <text x="12" y="102" fontSize="10" fill="currentColor" opacity=".6">Ilustración demostrativa</text>
    </svg>
  );
}
