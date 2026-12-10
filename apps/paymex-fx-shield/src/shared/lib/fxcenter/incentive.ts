/**
 * Incentivo de $1,000 MXN al cliente: tres interpretaciones como hipótesis comerciales, no promesas.
 * Ninguna supone que Pay Mex ya tiene fondos, autorización ni producto estructurado.
 */
import { mulberry32, gaussian } from "../fx";

export const INCENTIVE_CAP_MXN = 1_000;

export interface IncentiveAssumptions {
  /** Operaciones elegibles por mes (supuesto). */
  eligibleOpsPerMonth: number;
  /** Fracción de operaciones que se verifican documentalmente. */
  verifiedShare: number;
  /** Comisión tecnológica de Pay Mex por operación (supuesto), MXN. */
  feePerOpMxn: number;
  /** CAC actual sin incentivo (supuesto), MXN. */
  baselineCacMxn: number;
  /** Fracción de clientes nuevos sobre las operaciones elegibles. */
  newClientShare: number;
}

export const DEMO_INCENTIVE: IncentiveAssumptions = Object.freeze({
  eligibleOpsPerMonth: 40,
  verifiedShare: 0.75,
  feePerOpMxn: 4_000,
  baselineCacMxn: 9_000,
  newClientShare: 0.5,
});

export interface IncentiveOption {
  id: "A" | "B" | "C";
  name: string;
  objective: string;
  trigger: string;
  formula: string;
  expectedPerOpMxn: number;
  monthlyBudgetMxn: number;
  cacMxn: number;
  marginImpactPct: number;
  abuseRisk: "bajo" | "medio" | "alto";
  abuseNotes: string;
  accounting: string;
  legal: string;
  example: string;
}

/** Probabilidad de que el tipo al vencimiento supere el umbral (log-normal, Monte Carlo con semilla). */
export function exceedProbability(spot: number, threshold: number, vol: number, days: number, paths = 4000, seed = 1000): number {
  const rng = mulberry32(seed);
  const t = days / 365;
  let hits = 0;
  for (let i = 0; i < paths; i += 1) {
    if (spot * Math.exp(-0.5 * vol * vol * t + vol * Math.sqrt(t) * gaussian(rng)) > threshold) hits += 1;
  }
  return hits / paths;
}

export function compareIncentives(a: IncentiveAssumptions, fx: { spot: number; threshold: number; vol: number; days: number }): IncentiveOption[] {
  const ops = a.eligibleOpsPerMonth;
  const newClients = Math.max(1, ops * a.newClientShare);
  const build = (perOp: number, payingOps: number) => {
    const monthly = perOp * payingOps;
    return { expectedPerOpMxn: perOp, monthlyBudgetMxn: monthly, cacMxn: a.baselineCacMxn + monthly / newClients, marginImpactPct: monthly / (a.feePerOpMxn * ops) };
  };
  const rebate = Math.min(INCENTIVE_CAP_MXN, 0.2 * a.feePerOpMxn);
  const pExceed = exceedProbability(fx.spot, fx.threshold, fx.vol, fx.days);
  return [
    {
      id: "A",
      name: "Bono promocional fijo",
      objective: "Adquirir clientes nuevos que completen una operación elegible.",
      trigger: "Primera operación elegible completada y verificada.",
      formula: "$1,000 MXN fijos; uno por RFC; monto mínimo de operación.",
      ...build(INCENTIVE_CAP_MXN, ops * a.newClientShare),
      abuseRisk: "alto",
      abuseNotes: "Fraccionar operaciones, cuentas duplicadas, operaciones ficticias; exige KYC, un bono por RFC y monto mínimo.",
      accounting: "Gasto de promoción o descuento comercial: validar con contador.",
      legal: "Términos y condiciones de la promoción; revisar protección al consumidor y PLD.",
      example: `${Math.round(ops * a.newClientShare)} clientes nuevos × $1,000 = $${Math.round(1000 * ops * a.newClientShare).toLocaleString("es-MX")} MXN al mes.`,
    },
    {
      id: "B",
      name: "Reembolso parcial de comisión",
      objective: "Fidelizar y premiar operaciones verificadas sin crear una obligación cambiaria.",
      trigger: "Operación verificada documentalmente (factura, pago y conciliación).",
      formula: "mín($1,000; 20 % de la comisión de la operación).",
      ...build(rebate, ops * a.verifiedShare),
      abuseRisk: "medio",
      abuseNotes: "Solo sobre comisiones efectivamente cobradas; tope mensual por cliente.",
      accounting: "Reducción del ingreso por comisión (descuento sobre venta): validar con contador.",
      legal: "Cláusula en contrato de servicios; sin componente cambiario.",
      example: `Comisión $${a.feePerOpMxn.toLocaleString("es-MX")} × 20 % = $${Math.round(rebate).toLocaleString("es-MX")} por operación verificada.`,
    },
    {
      id: "C",
      name: "Compensación contractual por desviación cambiaria",
      objective: "Compartir parte del golpe si el tipo de cambio supera el presupuesto.",
      trigger: `Tipo al vencimiento > ${fx.threshold.toFixed(4)} MXN (umbral pactado).`,
      formula: "mín($1,000; (S_T − umbral) × monto); requiere cobertura espejo y reserva.",
      ...build(INCENTIVE_CAP_MXN * pExceed, ops),
      abuseRisk: "alto",
      abuseNotes: "Selección adversa: lo piden más quienes esperan que el peso se deprecie; requiere límites y suscripción.",
      accounting: "Pasivo contingente y reserva; posible tratamiento de derivado: validar con auditor.",
      legal: "Solo con producto legalmente estructurado y autorizado; no es seguro ni garantía cambiaria.",
      example: `P(superar umbral) ≈ ${(pExceed * 100).toFixed(0)} % → costo esperado ≈ $${Math.round(INCENTIVE_CAP_MXN * pExceed).toLocaleString("es-MX")} por operación, más cobertura espejo y reserva.`,
    },
  ];
}

/** Alternativa sugerida para un piloto limitado: la de menor riesgo de abuso que no crea obligación cambiaria. */
export const RECOMMENDED_INCENTIVE: IncentiveOption["id"] = "B";
