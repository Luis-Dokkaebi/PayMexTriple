"use client";

import { useMemo, useState } from "react";
import catalog from "@/data/demo/catalog.json";
import sourcing from "@/data/demo/sourcing.json";
import type { CategoryKey } from "@/lib/agents/intent";
import { christmasCheck, grossMargin, landedCost, type FreightMode } from "@/lib/trade/landed";
import { exposureProfile } from "@/lib/trade/risk";
import { fmtMXN, fmtPct, fmtUSD } from "@/shared/lib/format";
import { DataTag, PhoneCard, PhoneSegmented } from "@/shared/components/onboarding/phoneUi";

const PROFILES = [
  { value: "emprendedor", label: "Botas", who: "Emprendedor que quiere vender botas", category: "calzado", qty: 500 },
  { value: "creador", label: "Lámparas", who: "Creador de contenido con lámparas", category: "iluminacion", qty: 300 },
  { value: "consumidor", label: "Suéteres", who: "Grupo de consumidores que compra suéteres", category: "textil", qty: 150 },
] as const;

type ProfileId = (typeof PROFILES)[number]["value"];

const FREIGHT = sourcing.freight as FreightMode[];
const IMPORT_MODES = FREIGHT.filter((f) => f.id !== "terrestre");
const LAND_MODE = FREIGHT.find((f) => f.id === "terrestre") ?? FREIGHT[0];
const RATES = { rDomestic: 0.09, rForeign: 0.04, vol: 0.12 };
const HORIZONS = [30, 60, 90] as const;
/** Fecha de pedido fija (15 oct) para que el chequeo navideño sea reproducible y no dependa del reloj. */
const ORDER_DATE = new Date(Date.UTC(2026, 9, 15));
const DATE_FMT: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", timeZone: "UTC" };

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <PhoneCard>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">Paso {n}</p>
      <p className="mt-0.5 text-sm font-semibold text-white">{title}</p>
      <div className="mt-3">{children}</div>
    </PhoneCard>
  );
}

/** Inciso C en el teléfono: de la intención a la compra con los datos demostrativos de esta app. */
export function IncisoPhoneDemo() {
  const [profileId, setProfileId] = useState<ProfileId>("emprendedor");
  const [modeId, setModeId] = useState<FreightMode["id"]>("maritimo");
  const profile = PROFILES.find((p) => p.value === profileId) ?? PROFILES[0];
  const key = profile.category as CategoryKey;
  const category = catalog[key];
  const top = category.opportunities[0];
  const importMode = IMPORT_MODES.find((m) => m.id === modeId) ?? IMPORT_MODES[0];

  const rows = useMemo(() => {
    const unitBase = sourcing.unitUsdByCategory[key];
    return sourcing.suppliers.map((s) => {
      const domestic = "domestic" in s && s.domestic === true;
      const mode = domestic ? LAND_MODE : importMode;
      const qty = Math.max(profile.qty, s.moq);
      const cost = landedCost({ unitUsd: +(unitBase * s.priceFactor).toFixed(2), qty, kgPerUnit: category.kgPerUnit, freight: mode, tariffPct: category.tariffPct, fxRate: sourcing.fxRate, domestic });
      const xmas = christmasCheck(ORDER_DATE, s.leadDays, mode.transitDays);
      return { id: s.id, country: s.country, quality: s.quality, domestic, qty, cost, xmas, margin: grossMargin(category.retailMxn, cost.perUnitMxn) };
    });
  }, [key, category, importMode, profile.qty]);

  const eligible = rows.filter((r) => r.xmas.onTime && r.quality >= 3);
  const best = (eligible.length > 0 ? eligible : rows).reduce((a, b) => (b.margin > a.margin ? b : a));
  // Si el mejor es nacional, la exposición se muestra para la mejor alternativa importada (comparación).
  const imports = rows.filter((r) => !r.domestic);
  const importPool = imports.filter((r) => r.xmas.onTime && r.quality >= 3);
  const fxRef = best.domestic ? (importPool.length > 0 ? importPool : imports).reduce((a, b) => (b.margin > a.margin ? b : a)) : best;
  const usdPayable = Math.round(fxRef.cost.goodsUsd + fxRef.cost.freightUsd);
  const exposure = useMemo(() => exposureProfile({ usd: usdPayable, spot: sourcing.fxRate, ...RATES, horizons: HORIZONS }), [usdPayable]);

  return (
    <div className="space-y-4">
      <PhoneCard>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-white">¿Quién eres?</p>
          <DataTag>Demostrativo</DataTag>
        </div>
        <div className="mt-3">
          <PhoneSegmented label={profile.who} value={profileId} options={PROFILES} onChange={setProfileId} />
        </div>
        <p className="mt-3 text-xs text-zinc-500">Pedido simulado el 15 de octubre · {profile.qty} piezas · tipo de cambio {sourcing.fxRate.toFixed(2)}.</p>
      </PhoneCard>

      <Step n={1} title="Qué vender">
        <p className="text-base font-semibold text-white">{top.name}</p>
        <p className="text-xs text-zinc-400">Puntaje de tendencia {top.score}/100 · señales demostrativas</p>
        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          {Object.entries(top.signals).slice(0, 4).map(([k, v]) => (
            <div key={k}>
              <dt className="capitalize text-zinc-500">{k}</dt>
              <dd className="text-zinc-200">{v}</dd>
            </div>
          ))}
        </dl>
      </Step>

      <Step n={2} title="Dónde comprar">
        <PhoneSegmented label="Flete internacional" value={modeId} options={IMPORT_MODES.map((m) => ({ value: m.id, label: m.label }))} onChange={setModeId} />
        <ul className="mt-3 divide-y divide-white/10">
          {rows.map((r) => (
            <li key={r.id} className={`flex items-center justify-between gap-3 py-2.5 ${r.xmas.onTime ? "" : "opacity-60"}`}>
              <div className="min-w-0">
                <p className="text-sm text-zinc-100">
                  {r.country}
                  {r.id === best.id && <span className="ml-2 rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">Mejor opción</span>}
                </p>
                <p className="text-xs text-zinc-500">
                  {r.xmas.onTime ? `Llega ${r.xmas.arrival.toLocaleDateString("es-MX", DATE_FMT)}` : "No llega a Navidad"} · calidad {r.quality}/5
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums text-white">{fmtMXN(r.cost.perUnitMxn)}</p>
                <p className={`text-xs tabular-nums ${r.margin >= 0 ? "text-emerald-300" : "text-red-300"}`}>margen {fmtPct(r.margin)}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-zinc-500">Costo puesto en México por pieza: mercancía, flete, arancel, DTA y agente. El IVA de importación va aparte (acreditable).</p>
      </Step>

      <Step n={3} title="Cuánto arriesgas en dólares">
        <p className="text-sm text-zinc-300">
          {best.domestic
            ? `El mejor proveedor es nacional: no hay exposición cambiaria. Si importaras de ${fxRef.country}, pagarías ${fmtUSD(usdPayable)}. Si el dólar sube antes de pagar:`
            : `Debes pagar ${fmtUSD(usdPayable)} a ${fxRef.country}. Si el dólar sube antes de pagar:`}
        </p>
        <ul className="mt-3 divide-y divide-white/10">
          {exposure.map((p) => (
            <li key={p.days} className="flex items-baseline justify-between gap-3 py-2">
              <span className="text-sm text-zinc-300">{p.days} días</span>
              <span className="text-right">
                <span className="block text-base font-bold tabular-nums text-amber-200">{fmtMXN(p.loss95Mxn)}</span>
                <span className="block text-xs tabular-nums text-zinc-500">fijar con forward: {fmtMXN(p.forwardCostMxn)}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-zinc-500">Pérdida al 95 % (3,000 trayectorias, vol. 12 %) y costo teórico de fijar con forward. No son cotizaciones.</p>
      </Step>

      <Step n={4} title="Decide">
        <p className="text-sm text-zinc-300">
          {best.xmas.onTime
            ? `Con ${best.country} por ${best.domestic ? LAND_MODE.label.toLowerCase() : importMode.label.toLowerCase()}, la mercancía llega antes del 15 de diciembre con margen ${fmtPct(best.margin)}.`
            : `Ningún proveedor llega a Navidad con ${importMode.label.toLowerCase()}. Prueba otro flete u ordena antes del ${best.xmas.orderBy.toLocaleDateString("es-MX", DATE_FMT)}.`}
        </p>
        <p className="mt-2 text-xs text-zinc-500">Los agentes recomiendan; tú apruebas. Nada se compra ni se paga desde esta vista.</p>
      </Step>
    </div>
  );
}
