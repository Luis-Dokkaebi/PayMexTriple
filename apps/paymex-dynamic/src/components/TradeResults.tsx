"use client";

import { useEffect, useMemo, useState } from "react";
import sourcing from "@/data/demo/sourcing.json";
import type { Category, CategoryKey } from "@/lib/agents/intent";
import { checkAction, type ActionKind } from "@/lib/governance/policies";
import { grossMargin, IVA_PCT, landedCost, type FreightMode } from "@/lib/trade/landed";
import { christmasCutoff, exposureProfile, pruneSlow } from "@/lib/trade/risk";
import { Tag, type TagKind } from "@/shared/components/Tag";
import { fmtMXN, fmtPct, fmtUSD } from "@/shared/lib/format";
import { RiskModule } from "./RiskModule";
import { PortDelay } from "./PortDelay";

const FREIGHT = sourcing.freight as FreightMode[];
const IMPORT_MODES = FREIGHT.filter((f) => f.id !== "terrestre");
const LAND_MODE = FREIGHT.find((f) => f.id === "terrestre") ?? FREIGHT[0];
const RATES = { rDomestic: 0.09, rForeign: 0.04, vol: 0.12 };
const HORIZONS = [30, 60, 90] as const;
const DATE_FMT: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" };
const LOG_SIZE = 6;
const DAY_MS = 86_400_000;

export interface TradeSignals {
  pruned: string[];
  onTime: boolean;
  usdPayable: number;
  supplier: string;
}

export interface TradeResultsProps {
  intent: string;
  categoryKey: CategoryKey;
  category: Category;
  qty: number;
  location: string;
  stage: number;
  killSwitch: boolean;
  onSignals?: (s: TradeSignals) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function parseIso(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Fecha de pedido simulada: hoy, o el 15 de octubre si ya pasó (para que la simulación navideña tenga sentido). */
function defaultOrderIso(now = new Date()): string {
  const oct15 = new Date(now.getFullYear(), 9, 15);
  return toIso(now > oct15 ? oct15 : now);
}

interface PanelProps {
  n: number;
  title: string;
  /** Micro-encabezado: qué capacidad demuestra el paso. */
  kicker: string;
  tag?: TagKind;
  children: React.ReactNode;
}

function Panel({ n, title, kicker, tag = "Escenario simulado", children }: PanelProps) {
  return (
    <section aria-labelledby={`panel-${n}`} className="anim-fade-up rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="mb-1 font-mono text-[11px] uppercase tracking-wide text-kiilo dark:text-kiilo-light">Paso {n} · {kicker}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`panel-${n}`} className="text-lg font-semibold">
          <span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-pm-deep font-mono text-sm text-white dark:bg-pm-accent dark:text-pm-ink">{n}</span>
          {title}
        </h3>
        <Tag kind={tag} />
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function TradeResults({ intent, categoryKey, category, qty, location, stage, killSwitch, onSignals }: TradeResultsProps) {
  const [modeId, setModeId] = useState<FreightMode["id"]>("maritimo");
  const [orderIso, setOrderIso] = useState(defaultOrderIso);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [showRisk, setShowRisk] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [pending, setPending] = useState<ActionKind | null>(null);

  const orderDate = useMemo(() => parseIso(orderIso) ?? parseIso(defaultOrderIso()) ?? new Date(), [orderIso]);
  const cutoff = christmasCutoff(orderDate);
  const importMode = IMPORT_MODES.find((m) => m.id === modeId) ?? IMPORT_MODES[0];

  const rows = useMemo(() => {
    const unitBase = sourcing.unitUsdByCategory[categoryKey];
    return sourcing.suppliers.map((s) => {
      const domestic = "domestic" in s && s.domestic === true;
      const mode = domestic ? LAND_MODE : importMode;
      const unitUsd = +(unitBase * s.priceFactor).toFixed(2);
      const orderQty = Math.max(qty, s.moq);
      const base = { unitUsd, qty: orderQty, kgPerUnit: category.kgPerUnit, tariffPct: category.tariffPct, fxRate: sourcing.fxRate, domestic };
      const cost = landedCost({ ...base, freight: mode });
      const alternatives = (domestic ? [LAND_MODE] : IMPORT_MODES).map((f) => ({ mode: f, cost: landedCost({ ...base, freight: f }) }));
      const [timing] = pruneSlow([s], orderDate, mode.transitDays, christmasCutoff(orderDate));
      return { ...s, domestic, mode, unitUsd, orderQty, cost, alternatives, margin: grossMargin(category.retailMxn, cost.perUnitMxn), arrival: timing.arrival, pruned: timing.pruned };
    });
  }, [categoryKey, category, qty, importMode, orderDate]);

  const live = rows.filter((r) => !r.pruned && r.quality >= 3);
  const pool = live.length > 0 ? live : rows;
  const best = pool.reduce((a, b) => (b.margin > a.margin ? b : a));
  const picked = rows.find((r) => r.id === supplierId);
  const supplier = picked && !picked.pruned ? picked : best;
  const autoSwitched = Boolean(picked?.pruned);
  const prunedRows = rows.filter((r) => r.pruned);

  const usdPayable = supplier.domestic ? 0 : Math.round(supplier.cost.goodsUsd + supplier.cost.freightUsd);
  const exposure = useMemo(() => exposureProfile({ usd: usdPayable, spot: sourcing.fxRate, ...RATES, horizons: HORIZONS }), [usdPayable]);
  const hedge60 = exposure.find((p) => p.days === 60);
  const hedgePerUnit = (hedge60?.forwardCostMxn ?? 0) / supplier.orderQty;
  const netPrice = category.retailMxn / (1 + IVA_PCT);
  const netMargin = (netPrice - supplier.cost.perUnitMxn - hedgePerUnit) / netPrice;

  const prunedKey = prunedRows.map((r) => r.node).join(",");
  useEffect(() => {
    onSignals?.({ pruned: prunedKey ? prunedKey.split(",") : [], onTime: !supplier.pruned, usdPayable, supplier: supplier.country });
  }, [prunedKey, supplier.pruned, supplier.country, usdPayable, onSignals]);

  function pushLog(line: string) {
    setLog((l) => [line, ...l].slice(0, LOG_SIZE));
  }

  function act(action: ActionKind, label: string, approved = false) {
    const d = checkAction(action, { killSwitch, humanApproved: approved });
    if (d.requiresHumanApproval && !approved && !d.allowed && !killSwitch) {
      setPending(action);
      return;
    }
    setPending(null);
    const suffix = d.requiresHumanApproval && d.allowed ? " En esta demo no se mueve dinero." : "";
    pushLog(`${label}: ${d.reason}${suffix}`);
  }

  const year = orderDate.getUTCFullYear();
  const presets = [
    [`${year}-09-15`, "15 sep"],
    [`${year}-10-15`, "15 oct"],
    [`${year}-11-01`, "1 nov"],
  ] as const;

  return (
    <div className="space-y-5">
      {stage >= 1 && (
        <Panel n={1} kicker="Señal verificada de demanda" title={`Descubre qué vender · «${intent}»`}>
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
        <Panel n={2} kicker="Poda autoevolutiva de proveedores (restricción temporal < 15 dic)" title="Encuentra dónde comprar · China, Turquía, Brasil, México">
          <div className="mb-4 flex flex-wrap items-end gap-3 text-sm">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-zinc-500">Fecha de pedido (simulación)</span>
              <input type="date" value={orderIso} onChange={(e) => e.target.value && setOrderIso(e.target.value)} className="rounded-lg border border-zinc-300 bg-transparent px-2 py-1 font-mono dark:border-zinc-700" />
            </label>
            {presets.map(([iso, label]) => (
              <button key={iso} type="button" aria-pressed={orderIso === iso} onClick={() => setOrderIso(iso)} className={`rounded-full px-3 py-1 ${orderIso === iso ? "bg-pm-deep text-white dark:bg-pm-accent dark:text-pm-ink" : "border border-zinc-300 dark:border-zinc-700"}`}>
                {label}
              </button>
            ))}
            <div role="radiogroup" aria-label="Flete internacional" className="flex gap-1">
              {IMPORT_MODES.map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={modeId === m.id} onClick={() => setModeId(m.id)} className={`rounded-full px-3 py-1 ${modeId === m.id ? "bg-pm-deep text-white dark:bg-pm-accent dark:text-pm-ink" : "border border-zinc-300 dark:border-zinc-700"}`}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead className="text-left text-xs uppercase text-zinc-500">
                <tr>
                  <th scope="col" className="py-2">Elegir</th>
                  <th scope="col">País</th>
                  <th scope="col">Precio unitario</th>
                  <th scope="col">MOQ</th>
                  <th scope="col">Calidad</th>
                  <th scope="col">Llega</th>
                  <th scope="col">Margen bruto</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className={`border-t border-zinc-200 dark:border-zinc-800 ${s.pruned ? "opacity-50" : ""}`}>
                    <td className="py-2">
                      <input type="radio" name="supplier" aria-label={`Elegir ${s.country}`} disabled={s.pruned} checked={s.id === supplier.id} onChange={() => setSupplierId(s.id)} className="accent-pm-deep" />
                    </td>
                    <td>
                      <span className={s.pruned ? "line-through" : ""}>{s.country}</span> <span className="text-xs text-zinc-500">({s.domestic ? "nacional · terrestre" : s.region})</span>
                      {s.id === best.id && !s.pruned && <span className="ml-2 text-xs font-semibold text-pm-deep dark:text-pm-accent">recomendado</span>}
                      {s.pruned && <span className="ml-2 text-xs font-semibold text-red-600 dark:text-red-400">podado</span>}
                    </td>
                    <td className="font-mono">{fmtUSD(s.unitUsd, 2)}</td>
                    <td className="font-mono">{s.moq}</td>
                    <td aria-label={`${s.quality} de 5`}>{"★".repeat(s.quality)}<span className="text-zinc-300 dark:text-zinc-700">{"★".repeat(5 - s.quality)}</span></td>
                    <td className="font-mono text-xs">{s.arrival.toLocaleDateString("es-MX", DATE_FMT)}</td>
                    <td className="font-mono">{fmtPct(s.margin)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 rounded-xl bg-kiilo/10 p-3 text-sm" aria-live="polite">
            <p className="font-semibold">Autoevolución · arista A → B: ¿llega antes del 15 de diciembre?</p>
            {prunedRows.length === 0 ? (
              <p>Todos los proveedores llegan a tiempo con flete {importMode.label.toLowerCase()}.</p>
            ) : (
              <ul className="mt-1 space-y-0.5 font-mono text-xs">
                {prunedRows.map((r) => (
                  <li key={r.id}>› B1 poda {r.country}: llegaría el {r.arrival.toLocaleDateString("es-MX", DATE_FMT)} &gt; {cutoff.toLocaleDateString("es-MX", DATE_FMT)}</li>
                ))}
              </ul>
            )}
            {autoSwitched && <p className="mt-1 text-xs">Tu proveedor elegido fue podado; se usa el recomendado ({supplier.country}).</p>}
          </div>
        </Panel>
      )}

      {stage >= 3 && (
        <Panel n={3} kicker="Costo puesto en México + cobertura FX integrada en el margen" tag="Modelo Kiilonova" title={`Costo puesto${location ? ` en ${location}` : " en México"} · ${supplier.country}`}>
          <div className="grid gap-4 md:grid-cols-2">
            {supplier.alternatives.map(({ mode, cost }) => {
              const active = mode.id === supplier.mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  disabled={supplier.domestic}
                  onClick={() => setModeId(mode.id)}
                  className={`rounded-xl border-2 p-4 text-left ${active ? "border-pm-accent" : "border-zinc-200 dark:border-zinc-800"}`}
                >
                  <p className="font-semibold">{mode.label} · {mode.transitDays} días</p>
                  <dl className="mt-2 grid grid-cols-2 gap-y-1 font-mono text-xs">
                    <dt className="font-sans text-zinc-500">Mercancía</dt><dd>{fmtUSD(cost.goodsUsd)}</dd>
                    <dt className="font-sans text-zinc-500">Flete</dt><dd>{fmtUSD(cost.freightUsd)}</dd>
                    <dt className="font-sans text-zinc-500">Arancel ({fmtPct(supplier.domestic ? 0 : category.tariffPct, 0)})</dt><dd>{fmtMXN(cost.tariffMxn)}</dd>
                    <dt className="font-sans text-zinc-500">DTA + agente aduanal</dt><dd>{fmtMXN(cost.dtaMxn + cost.brokerMxn)}</dd>
                    <dt className="font-sans text-zinc-500">IVA importación (acreditable)</dt><dd>{fmtMXN(cost.ivaMxn)}</dd>
                    <dt className="font-sans font-semibold">Costo puesto total</dt><dd className="font-semibold">{fmtMXN(cost.totalMxn)}</dd>
                    <dt className="font-sans font-semibold">Por unidad</dt><dd className="font-semibold">{fmtMXN(cost.perUnitMxn, 2)}</dd>
                  </dl>
                  <p className="mt-2 text-xs text-zinc-500">Riesgo: {mode.risk}</p>
                </button>
              );
            })}
          </div>
          <div className={`mt-4 rounded-xl p-4 text-sm ${supplier.pruned ? "bg-amber-50 dark:bg-amber-950/30" : "bg-emerald-50 dark:bg-emerald-950/40"}`}>
            <p className="font-semibold">Simulación navideña · pedido el {orderDate.toLocaleDateString("es-MX", DATE_FMT)}</p>
            <p>
              Llega el {supplier.arrival.toLocaleDateString("es-MX", DATE_FMT)}.{" "}
              {supplier.pruned
                ? "Ningún proveedor llega antes del 15 de diciembre con esta fecha: prueba aéreo o adelanta el pedido."
                : "Llega antes del 15 de diciembre: a tiempo para vender en Navidad."}
            </p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <Kpi label="Precio de venta (con IVA)" value={fmtMXN(category.retailMxn)} />
            <Kpi label="Costo puesto por unidad" value={fmtMXN(supplier.cost.perUnitMxn, 2)} />
            <Kpi label="Cobertura FX por unidad (B → Risk)" value={supplier.domestic ? "No aplica (MXN)" : fmtMXN(hedgePerUnit, 2)} />
            <Kpi label="Margen neto" value={fmtPct(netMargin)} tone={netMargin > 0.25 ? "good" : "bad"} />
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            {supplier.orderQty} unidades · TC demostrativo {sourcing.fxRate.toFixed(2)} MXN/USD · margen neto sobre precio sin IVA, ya con el costo del forward a 60
            días · aranceles por validar con la fracción arancelaria real.
          </p>
          <PortDelay
            usdPayable={usdPayable}
            spot={sourcing.fxRate}
            rates={RATES}
            slackDays={Math.floor((cutoff.getTime() - supplier.arrival.getTime()) / DAY_MS)}
            netPrice={netPrice}
            qty={supplier.orderQty}
            netMargin={netMargin}
          />
        </Panel>
      )}

      {stage >= 4 && (
        <Panel n={4} kicker="Activación comercial (Shopify/WooCommerce) + puente vivo hacia Pay Mex Risk" title="Véndelo y protégelo">
          <div className="flex flex-wrap gap-2">
            <ActionBtn onClick={() => act("save", "Guardar")} disabled={killSwitch}>Guardar</ActionBtn>
            <ActionBtn onClick={() => act("request_quote", "Cotizar")} disabled={killSwitch}>Cotizar</ActionBtn>
            {["Shopify", "WooCommerce"].map((p) => (
              <ActionBtn key={p} onClick={() => pushLog(`Conectar ${p}: conexión simulada; en la demo no se publica en ninguna tienda.`)} disabled={killSwitch}>
                Conectar {p}
              </ActionBtn>
            ))}
            <ActionBtn onClick={() => act("pay_supplier", "Pagar anticipo al proveedor")} disabled={killSwitch} money>Pagar anticipo</ActionBtn>
            <ActionBtn onClick={() => act("contract_hedge", "Contratar cobertura")} disabled={killSwitch} money>Contratar cobertura</ActionBtn>
          </div>
          <button
            type="button"
            aria-expanded={showRisk}
            onClick={() => setShowRisk((v) => !v)}
            className="mt-4 w-full rounded-xl bg-pm-accent px-4 py-3 text-left font-semibold text-pm-ink hover:brightness-110 sm:w-auto"
          >
            {showRisk ? "Ocultar Pay Mex Risk" : "Analizar Exposición en Pay Mex Risk"}
          </button>
          {showRisk && (
            <div className="mt-4">
              <RiskModule exposure={exposure} usdPayable={usdPayable} domestic={supplier.domestic} spot={sourcing.fxRate} grossMargin={supplier.margin} netMargin={netMargin} />
            </div>
          )}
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
      <p className={`mt-1 font-mono font-semibold ${color}`}>{value}</p>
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
