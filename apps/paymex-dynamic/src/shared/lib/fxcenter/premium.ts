/**
 * Prima indicativa de cobertura: metodología conceptual, no una fórmula universal ni una cotización.
 * Cada componente dice qué dato real o validación actuarial necesita antes de usarse con un cliente.
 */
import { garmanKohlhagen } from "../fx";
import type { MarketAssumptions, OperationSide } from "./case";
import { cipForward, foreignRate, spotOf, volOf, type ForeignCurrency } from "./engine";

export interface PremiumComponent {
  id: "mirror" | "model" | "counterparty" | "expenses" | "margin";
  label: string;
  mxn: number;
  needs: string;
}

export interface PremiumBreakdown {
  components: PremiumComponent[];
  totalMxn: number;
  /** Prima total como fracción del valor expuesto en MXN. */
  pctOfExposure: number;
}

export const PREMIUM_ASSUMPTIONS = Object.freeze({
  volBumpForModelRisk: 0.02,
  counterpartyPdAnnual: 0.01,
  lgd: 0.6,
  expensesMxn: 1_500,
  commercialMargin: 0.15,
});

/** Desglose: costo de la cobertura espejo + carga por incertidumbre de modelo + riesgo de contraparte + gastos + margen comercial. */
export function indicativePremium(input: { market: MarketAssumptions; currency: ForeignCurrency; side: OperationSide; amount: number; dueDays: number }): PremiumBreakdown {
  const { market: m, currency, side, amount, dueDays } = input;
  const a = PREMIUM_ASSUMPTIONS;
  const years = dueDays / 365;
  const spot = spotOf(currency, m);
  const vol = volOf(currency, m);
  const rFor = foreignRate(currency, m);
  const strike = cipForward(spot, m.rMxn, rFor, dueDays);
  const type = side === "import" ? "call" : "put";
  const price = (v: number) => amount * garmanKohlhagen({ spot, strike, years, vol: v, rDomestic: m.rMxn, rForeign: rFor, type });
  const mirror = price(vol);
  const model = price(vol + a.volBumpForModelRisk) - mirror;
  const epe = 0.4 * vol * Math.sqrt(years) * amount * spot;
  const counterparty = a.counterpartyPdAnnual * a.lgd * epe * years;
  const subtotal = mirror + model + counterparty + a.expensesMxn;
  const margin = subtotal * a.commercialMargin;
  const components: PremiumComponent[] = [
    { id: "mirror", label: "Costo de la cobertura espejo (opción equivalente)", mxn: mirror, needs: "Cotización real de una contraparte autorizada" },
    { id: "model", label: "Carga por incertidumbre de modelo (+2 pts de volatilidad)", mxn: model, needs: "Validación actuarial de la volatilidad y su calibración" },
    { id: "counterparty", label: "Cargo por riesgo de contraparte (PD × LGD × exposición)", mxn: counterparty, needs: "PD y LGD de la contraparte habilitada" },
    { id: "expenses", label: "Gastos operativos", mxn: a.expensesMxn, needs: "Costeo operativo real" },
    { id: "margin", label: `Margen comercial (${Math.round(a.commercialMargin * 100)} %)`, mxn: margin, needs: "Política comercial aprobada" },
  ];
  const totalMxn = subtotal + margin;
  return { components, totalMxn, pctOfExposure: totalMxn / (amount * spot) };
}
