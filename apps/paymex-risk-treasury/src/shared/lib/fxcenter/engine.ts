/**
 * Motor del Centro de Riesgo Cambiario (simulación). Cada función responde una decisión concreta:
 * cuánto estoy expuesto, qué tan malo puede ponerse, y qué cuesta y qué deja sin cubrir cada alternativa.
 */
import { garmanKohlhagen, gaussian, mulberry32, percentile } from "../fx";
import { DEMO_CASE, DEMO_MARKET, type Currency, type Flow, type MarketAssumptions, type OperationSide } from "./case";

export const MC_PATHS = 5000;
export const MC_SEED = 20261201;
const DAY_COUNT = 360;
const YEAR_DAYS = 365;
const Z95 = 1.6449;
const Z75 = 0.6745;

export type ForeignCurrency = Exclude<Currency, "MXN">;

/** Tipo cruzado CNY/MXN implícito: (MXN/USD) ÷ (CNY/USD). */
export function crossRate(usdMxn: number, usdCny: number): number {
  if (!(usdMxn > 0) || !(usdCny > 0)) throw new Error("Cotizaciones deben ser positivas");
  return usdMxn / usdCny;
}

export interface TriangularCheck {
  implied: number;
  deviationBps: number;
  consistent: boolean;
}

/** Coherencia triangular: si CNY/MXN cotizado se aleja del implícito, hay un dato malo o una oportunidad que no existe en la práctica. */
export function triangularCheck(q: { usdMxn: number; usdCny: number; cnyMxn: number }, toleranceBps = 10): TriangularCheck {
  const implied = crossRate(q.usdMxn, q.usdCny);
  const deviationBps = ((q.cnyMxn - implied) / implied) * 10_000;
  return { implied, deviationBps, consistent: Math.abs(deviationBps) <= toleranceBps };
}

/** Volatilidad del cruce: σ² = σ₁² + σ₂² − 2ρσ₁σ₂ (rendimientos logarítmicos). */
export function crossVol(volUsdMxn: number, volUsdCny: number, rho: number): number {
  if (rho < -1 || rho > 1) throw new Error("Correlación fuera de [−1, 1]");
  return Math.sqrt(Math.max(0, volUsdMxn ** 2 + volUsdCny ** 2 - 2 * rho * volUsdMxn * volUsdCny));
}

/** Forward por paridad cubierta de tasas, tasas simples ACT/360: F = S·(1 + r_d·d/360)/(1 + r_f·d/360). */
export function cipForward(spot: number, rDomestic: number, rForeign: number, days: number): number {
  return (spot * (1 + (rDomestic * days) / DAY_COUNT)) / (1 + (rForeign * days) / DAY_COUNT);
}

export function spotOf(currency: ForeignCurrency, m: MarketAssumptions): number {
  return currency === "USD" ? m.usdMxn : crossRate(m.usdMxn, m.usdCny);
}

export function volOf(currency: ForeignCurrency, m: MarketAssumptions): number {
  return currency === "USD" ? m.volUsdMxn : crossVol(m.volUsdMxn, m.volUsdCny, m.rho);
}

export function foreignRate(currency: ForeignCurrency, m: MarketAssumptions): number {
  return currency === "USD" ? m.rUsd : m.rCny;
}

export interface NetBucket {
  currency: ForeignCurrency;
  bucket: 30 | 60 | 90;
  pagos: number;
  cobros: number;
  /** Cobros − pagos (negativo = posición corta en la divisa). */
  net: number;
  /** Neto solo con flujos contractuales. */
  netContractual: number;
}

const BUCKETS = [30, 60, 90] as const;

/** Exposición neta por divisa y vencimiento, separando lo contractual de lo probable. */
export function netExposure(flows: readonly Flow[]): NetBucket[] {
  const out: NetBucket[] = [];
  for (const currency of ["CNY", "USD"] as const) {
    for (const bucket of BUCKETS) {
      const inBucket = flows.filter((f) => f.currency === currency && f.dueDays <= bucket && f.dueDays > bucket - 30);
      const sum = (kind: Flow["kind"], onlyContract = false) =>
        inBucket.filter((f) => f.kind === kind && (!onlyContract || f.certainty === "contractual")).reduce((a, f) => a + f.amount, 0);
      out.push({ currency, bucket, pagos: sum("pago"), cobros: sum("cobro"), net: sum("cobro") - sum("pago"), netContractual: sum("cobro", true) - sum("pago", true) });
    }
  }
  return out;
}

export interface JointPaths {
  usdMxn: number[];
  usdCny: number[];
  cnyMxn: number[];
}

/** Monte Carlo conjunto de USD/MXN y USD/CNY con choques correlacionados (Cholesky 2×2); CNY/MXN sale del cruce, nunca se simula aparte. */
export function simulateJoint(m: MarketAssumptions, days: number, paths = MC_PATHS, seed = MC_SEED): JointPaths {
  const rng = mulberry32(seed);
  const t = days / YEAR_DAYS;
  const s = Math.sqrt(t);
  const k = Math.sqrt(1 - m.rho * m.rho);
  const usdMxn: number[] = [];
  const usdCny: number[] = [];
  const cnyMxn: number[] = [];
  for (let i = 0; i < paths; i += 1) {
    const g1 = gaussian(rng);
    const g2 = m.rho * g1 + k * gaussian(rng);
    const a = m.usdMxn * Math.exp((m.rMxn - m.rUsd - m.volUsdMxn ** 2 / 2) * t + m.volUsdMxn * s * g1);
    const b = m.usdCny * Math.exp((m.rCny - m.rUsd - m.volUsdCny ** 2 / 2) * t + m.volUsdCny * s * g2);
    usdMxn.push(a);
    usdCny.push(b);
    cnyMxn.push(a / b);
  }
  return { usdMxn, usdCny, cnyMxn };
}

export interface FanPoint {
  days: number;
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
}

/** Bandas del escenario del modelo (log-normal): no es una cotización futura ni un pronóstico. */
export function fanBands(spot: number, vol: number, drift: number, days: readonly number[]): FanPoint[] {
  return days.map((d) => {
    const t = d / YEAR_DAYS;
    const mu = Math.log(spot) + (drift - (vol * vol) / 2) * t;
    const sd = vol * Math.sqrt(t);
    const q = (z: number) => Math.exp(mu + z * sd);
    return { days: d, p5: q(-Z95), p25: q(-Z75), p50: q(0), p75: q(Z75), p95: q(Z95) };
  });
}

export interface TailStats {
  var95: number;
  es95: number;
}

/** VaR y ES al 95 % de una muestra de pérdidas. VaR no es la pérdida máxima. */
export function tailStats(losses: readonly number[]): TailStats {
  const sorted = [...losses].sort((a, b) => a - b);
  const var95 = percentile(sorted, 0.95);
  const tail = sorted.slice(Math.floor(sorted.length * 0.95));
  const es95 = tail.reduce((a, b) => a + b, 0) / Math.max(1, tail.length);
  return { var95: Math.max(0, var95), es95: Math.max(0, es95) };
}

export interface ScenarioPoint {
  rate: number;
  valueMxn: number;
  /** Positivo = mejor para el cliente que el tipo de referencia. */
  vsReferenceMxn: number;
  vsBudgetMxn: number;
}

export interface ScenarioSet {
  favorable: ScenarioPoint;
  central: ScenarioPoint;
  adverse: ScenarioPoint;
}

export interface OperationInput {
  side: OperationSide;
  currency: ForeignCurrency;
  amount: number;
  dueDays: number;
  budgetRate: number;
  market: MarketAssumptions;
  /** Si se indica, escenarios de estrés manual ±x % en lugar de percentiles del modelo. */
  shiftPct?: number;
  offsetAmount?: number;
  offsetProbability?: number;
  paths?: number;
  seed?: number;
}

export const DEMO_INPUT: OperationInput = Object.freeze({
  side: DEMO_CASE.side,
  currency: DEMO_CASE.currency,
  amount: DEMO_CASE.amount,
  dueDays: DEMO_CASE.dueDays,
  budgetRate: DEMO_CASE.budgetRate,
  market: DEMO_MARKET,
  offsetAmount: 300_000,
  offsetProbability: DEMO_CASE.offsetProbability,
});

function validate(input: OperationInput): void {
  if (!(input.amount > 0)) throw new Error("El monto debe ser positivo");
  if (!(input.dueDays > 0 && input.dueDays <= 366)) throw new Error("El plazo debe estar entre 1 y 366 días");
  if (!(input.budgetRate > 0)) throw new Error("El tipo de presupuesto debe ser positivo");
  if (input.shiftPct !== undefined && !(input.shiftPct > 0 && input.shiftPct < 1)) throw new Error("El estrés manual debe estar entre 0 % y 100 %");
}

function point(rate: number, input: OperationInput, reference: number): ScenarioPoint {
  const sign = input.side === "import" ? -1 : 1;
  return {
    rate,
    valueMxn: rate * input.amount,
    vsReferenceMxn: sign * (rate - reference) * input.amount,
    vsBudgetMxn: sign * (rate - input.budgetRate) * input.amount,
  };
}

export type StrategyId = "none" | "natural" | "forward" | "option" | "future" | "swap";

export interface StrategyResult {
  id: StrategyId;
  name: string;
  instrument: string;
  available: boolean;
  availabilityNote: string;
  /** Costo inicial o prima (MXN). Positivo = paga el cliente. */
  upfrontMxn: number;
  collateral: string;
  /** Resultado en MXN (costo si importa, ingreso si exporta) por escenario. */
  outcomes: { favorable: number; central: number; adverse: number } | null;
  tail: TailStats | null;
  /** ES 95 % como fracción del ES sin cobertura (1 = no reduce nada). */
  residualRatio: number | null;
  counterpartyRisk: string;
  liquidity: string;
  flexibility: string;
  maturity: string;
  requirements: string[];
  provider: string;
}

export interface FxAnalysis {
  input: OperationInput;
  reference: number;
  vol: number;
  forward: number;
  forwardPoints: number;
  exposureMxn: number;
  scenarios: ScenarioSet;
  scenarioKind: "modelo" | "estrés manual";
  tail: TailStats;
  strategies: StrategyResult[];
  paths: number;
  seed: number;
}

function quantiles(values: readonly number[], side: OperationSide): { favorable: number; central: number; adverse: number } {
  const sorted = [...values].sort((a, b) => a - b);
  const lo = percentile(sorted, 0.05);
  const hi = percentile(sorted, 0.95);
  return side === "import" ? { favorable: lo, central: percentile(sorted, 0.5), adverse: hi } : { favorable: hi, central: percentile(sorted, 0.5), adverse: lo };
}

const UNVERIFIED = "Sin contraparte verificada";

/** Compara alternativas sobre las mismas trayectorias simuladas; no elige por el cliente. */
export function compareStrategies(input: OperationInput, joint: JointPaths): StrategyResult[] {
  const { market: m, amount: A, side, currency, dueDays } = input;
  const s = side === "import" ? 1 : -1;
  const x0 = spotOf(currency, m);
  const xT = currency === "USD" ? joint.usdMxn : joint.cnyMxn;
  const refValue = A * x0;
  const lossOf = (v: number) => s * (v - refValue);
  const years = dueDays / YEAR_DAYS;
  const vol = volOf(currency, m);
  const rFor = foreignRate(currency, m);
  const F = cipForward(x0, m.rMxn, rFor, dueDays);
  const evaluate = (values: number[], upfrontMxn: number) => ({ outcomes: quantiles(values, side), tail: tailStats(values.map(lossOf)), upfrontMxn });

  const none = evaluate(xT.map((x) => A * x), 0);
  const ratio = (t: TailStats) => (none.tail.es95 > 0 ? t.es95 / none.tail.es95 : 0);

  const O = Math.min(input.offsetAmount ?? 0, A);
  const p = input.offsetProbability ?? 1;
  const offsetRng = mulberry32((input.seed ?? MC_SEED) + 7);
  const natural = O > 0 ? evaluate(xT.map((x) => A * x0 + (A - (offsetRng() < p ? O : 0)) * (x - x0)), 0) : null;

  const premiumPerUnit = garmanKohlhagen({ spot: x0, strike: F, years, vol, rDomestic: m.rMxn, rForeign: rFor, type: side === "import" ? "call" : "put" });
  const premium = premiumPerUnit * A;
  const option = evaluate(xT.map((x) => (side === "import" ? A * Math.min(x, F) + premium : A * Math.max(x, F) - premium)), premium);

  const lot = 10_000;
  const usdNotional = currency === "USD" ? A : A / m.usdCny;
  const lots = Math.round(usdNotional / lot);
  const fUsd = cipForward(m.usdMxn, m.rMxn, m.rUsd, dueDays);
  const future = evaluate(xT.map((x, i) => A * x - s * lots * lot * (joint.usdMxn[i] - fUsd)), 0);

  const base = { counterpartyRisk: "", liquidity: "", flexibility: "", maturity: `${dueDays} días`, provider: UNVERIFIED };
  return [
    { ...base, id: "none", name: "Sin cobertura", instrument: "Comprar la divisa al tipo de cambio del día de pago.", available: true, availabilityNote: "Siempre disponible.", ...none, collateral: "No aplica", residualRatio: 1, counterpartyRisk: "Ninguno adicional", liquidity: "Necesitas los MXN el día del pago", flexibility: "Total, pero sin protección", requirements: ["Ninguno"], provider: "No aplica" },
    natural
      ? { ...base, id: "natural", name: "Cobertura natural", instrument: `Netear el cobro probable de ${O.toLocaleString("es-MX")} ${currency} contra el pago.`, available: true, availabilityNote: `El cobro es probable (${Math.round(p * 100)} %): si no llega, esa parte queda expuesta.`, ...natural, collateral: "No aplica", residualRatio: ratio(natural.tail), counterpartyRisk: "Riesgo de que el cliente que te paga no cumpla", liquidity: "Depende de que las fechas coincidan", flexibility: "Alta", requirements: ["Cuenta en la divisa", "Fechas de cobro y pago alineadas"], provider: "No aplica" }
      : { ...base, id: "natural", name: "Cobertura natural", instrument: "No hay flujos compensatorios en la misma divisa.", available: false, availabilityNote: "Sin flujos compensatorios registrados.", outcomes: null, tail: null, upfrontMxn: 0, collateral: "No aplica", residualRatio: null, requirements: [], provider: "No aplica" },
    { ...base, id: "forward", name: "Forward OTC", instrument: `Contrato bilateral para comprar ${currency} a ${F.toFixed(4)} MXN en ${dueDays} días.`, available: true, availabilityNote: "Mediante contraparte autorizada; tipo por cotizar.", outcomes: { favorable: A * F, central: A * F, adverse: A * F }, tail: { var95: Math.max(0, lossOf(A * F)), es95: Math.max(0, lossOf(A * F)) }, upfrontMxn: 0, collateral: "Línea de crédito o garantía según la contraparte", residualRatio: 0, counterpartyRisk: "Alto: contrato bilateral", liquidity: "Obligación firme al vencimiento", flexibility: "Baja: cancelar tiene costo", requirements: ["Contrato marco con la contraparte", "Línea de crédito o garantía", "Expediente KYC"] },
    { ...base, id: "option", name: "Opción FX", instrument: `Derecho, no obligación, de ${side === "import" ? "comprar" : "vender"} ${currency} a ${F.toFixed(4)} MXN.`, available: true, availabilityNote: "Mediante contraparte autorizada; prima por cotizar.", ...option, collateral: "Prima pagada al inicio", residualRatio: ratio(option.tail), counterpartyRisk: "Medio: la contraparte debe pagar si ejerces", liquidity: "Prima al inicio", flexibility: "Alta: si el tipo mejora, no ejerces", requirements: ["Contrato con la contraparte", "Pago de prima", "Evaluación de adecuación"] },
    { ...base, id: "future", name: "Futuro listado (USD/MXN)", instrument: `${lots} contratos de USD ${lot.toLocaleString("es-MX")} como aproximación${currency === "CNY" ? "; deja riesgo base USD/CNY" : ""}.`, available: true, availabilityNote: "Acceso por intermediario autorizado, por verificar.", ...future, collateral: `Margen inicial y llamadas diarias (supuesto 5 % ≈ $${Math.round(0.05 * lots * lot * m.usdMxn).toLocaleString("es-MX")} MXN)`, residualRatio: ratio(future.tail), counterpartyRisk: "Bajo: cámara de compensación", liquidity: "Llamadas de margen diarias", flexibility: "Media: se puede cerrar antes", requirements: ["Cuenta con intermediario", "Capacidad para cubrir margen", "Contratos estandarizados"] },
    { ...base, id: "swap", name: "Swap de divisas", instrument: "Intercambio de flujos en dos monedas según contrato.", available: false, availabilityNote: "No corresponde: un solo flujo a 60 días; pensado para flujos recurrentes de largo plazo.", outcomes: null, tail: null, upfrontMxn: 0, collateral: "Según contrato", residualRatio: null, counterpartyRisk: "Alto: contrato bilateral", liquidity: "Flujos periódicos", flexibility: "Baja", requirements: ["Contrato ISDA o equivalente", "Flujos recurrentes"] },
  ];
}

/** Análisis completo de una operación. Determinista para una semilla dada. */
export function analyzeOperation(input: OperationInput = DEMO_INPUT): FxAnalysis {
  validate(input);
  const { market: m, currency, amount, dueDays } = input;
  const paths = input.paths ?? MC_PATHS;
  const seed = input.seed ?? MC_SEED;
  const reference = spotOf(currency, m);
  const vol = volOf(currency, m);
  const forward = cipForward(reference, m.rMxn, foreignRate(currency, m), dueDays);
  const joint = simulateJoint(m, dueDays, paths, seed);
  const xT = currency === "USD" ? joint.usdMxn : joint.cnyMxn;
  const rates =
    input.shiftPct !== undefined
      ? input.side === "import"
        ? { favorable: reference * (1 - input.shiftPct), central: forward, adverse: reference * (1 + input.shiftPct) }
        : { favorable: reference * (1 + input.shiftPct), central: forward, adverse: reference * (1 - input.shiftPct) }
      : quantiles(xT, input.side);
  const strategies = compareStrategies({ ...input, paths, seed }, joint);
  return {
    input,
    reference,
    vol,
    forward,
    forwardPoints: forward - reference,
    exposureMxn: amount * reference,
    scenarios: { favorable: point(rates.favorable, input, reference), central: point(rates.central, input, reference), adverse: point(rates.adverse, input, reference) },
    scenarioKind: input.shiftPct !== undefined ? "estrés manual" : "modelo",
    tail: strategies[0].tail ?? { var95: 0, es95: 0 },
    strategies,
    paths,
    seed,
  };
}
