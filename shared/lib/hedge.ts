/**
 * Comparador de estrategias: sin cobertura vs forward vs opción (Garman-Kohlhagen).
 * Todos los valores son demostrativos: no son cotizaciones.
 */
import {
  DAYS_PER_YEAR,
  forwardRate,
  garmanKohlhagen,
  lossStats,
  percentile,
  simulateTerminalRates,
  type Side,
} from "./fx";

export interface HedgeInput {
  side: Side;
  amountUsd: number;
  spot: number;
  days: number;
  /** Tasa doméstica MXN (anual, continua). Demostrativa. */
  rDomestic: number;
  /** Tasa extranjera USD (anual, continua). Demostrativa. */
  rForeign: number;
  vol: number;
  strike: number;
  /** Puntos forward en MXN. Si se omite se derivan del diferencial de tasas. */
  forwardPoints?: number;
}

export const DEFAULT_HEDGE_INPUT: HedgeInput = Object.freeze({
  side: "export",
  amountUsd: 100000,
  spot: 19,
  days: 60,
  rDomestic: 0.09,
  rForeign: 0.04,
  vol: 0.12,
  strike: 19,
});

export type StrategyId = "none" | "forward" | "option";

export interface Scenarios {
  pesimista: number;
  central: number;
  optimista: number;
}

export interface StrategyResult {
  id: StrategyId;
  label: string;
  /** Exportador: MXN recibidos. Importador: MXN pagados. */
  scenarios: Scenarios;
  /** Costo de la protección en MXN (negativo = favorece al cliente). */
  protectionCost: number;
  note: string;
}

export interface Comparison {
  forward: number;
  premiumPerUsd: number;
  rates: Scenarios;
  strategies: StrategyResult[];
  risk: { var95: number; es95: number };
}

const SIM_PATHS = 4000;
const SIM_SEED = 2026;

function validate(input: HedgeInput): void {
  const positives: [string, number][] = [
    ["monto", input.amountUsd],
    ["tipo de cambio", input.spot],
    ["plazo", input.days],
    ["volatilidad", input.vol],
    ["strike", input.strike],
  ];
  const bad = positives.find(([, v]) => !(Number.isFinite(v) && v > 0));
  if (bad) throw new Error(`El campo ${bad[0]} debe ser un número positivo`);
}

function settle(side: Side, strategy: StrategyId, rate: number, input: HedgeInput, fwd: number, premium: number) {
  const a = input.amountUsd;
  if (strategy === "forward") return a * fwd;
  if (strategy === "option") {
    return side === "export" ? a * Math.max(rate, input.strike) - premium : a * Math.min(rate, input.strike) + premium;
  }
  return a * rate;
}

export function resolveForward(input: HedgeInput): number {
  const years = input.days / DAYS_PER_YEAR;
  return input.forwardPoints !== undefined
    ? input.spot + input.forwardPoints
    : forwardRate(input.spot, input.rDomestic, input.rForeign, years);
}

export function compareStrategies(input: HedgeInput): Comparison {
  validate(input);
  const { side } = input;
  const years = input.days / DAYS_PER_YEAR;
  const fwd = resolveForward(input);
  const premiumPerUsd = garmanKohlhagen({
    spot: input.spot,
    strike: input.strike,
    years,
    vol: input.vol,
    rDomestic: input.rDomestic,
    rForeign: input.rForeign,
    type: side === "export" ? "put" : "call",
  });
  const premium = premiumPerUsd * input.amountUsd;

  const terminal = simulateTerminalRates({ spot: input.spot, vol: input.vol, days: input.days, paths: SIM_PATHS, seed: SIM_SEED });
  const low = percentile(terminal, 0.05);
  const mid = percentile(terminal, 0.5);
  const high = percentile(terminal, 0.95);
  const rates: Scenarios = side === "export"
    ? { pesimista: low, central: mid, optimista: high }
    : { pesimista: high, central: mid, optimista: low };

  const build = (id: StrategyId, label: string, protectionCost: number, note: string): StrategyResult => ({
    id,
    label,
    protectionCost,
    note,
    scenarios: {
      pesimista: settle(side, id, rates.pesimista, input, fwd, premium),
      central: settle(side, id, rates.central, input, fwd, premium),
      optimista: settle(side, id, rates.optimista, input, fwd, premium),
    },
  });

  const fwdCost = side === "export" ? (input.spot - fwd) * input.amountUsd : (fwd - input.spot) * input.amountUsd;
  const optionLabel = side === "export" ? "Opción (put USD)" : "Opción (call USD)";

  const strategies = [
    build("none", "Sin cobertura", 0, "Queda expuesto a todo el movimiento del tipo de cambio."),
    build("forward", "Forward", fwdCost, "Fija hoy el tipo de cambio; renuncia a movimientos favorables."),
    build("option", optionLabel, premium, "Paga prima; protege contra lo adverso y conserva lo favorable."),
  ];

  const unhedgedValues = terminal.map((r) => r * input.amountUsd);
  const risk = lossStats(unhedgedValues, input.spot * input.amountUsd, side);

  return { forward: fwd, premiumPerUsd, rates, strategies, risk };
}

export interface PayoffSeries {
  id: StrategyId;
  label: string;
  points: { x: number; y: number }[];
}

/** Payoff de las tres estrategias contra el tipo de cambio al vencimiento (±20 % del spot). */
export function payoffSeries(input: HedgeInput, count = 41): PayoffSeries[] {
  const { strategies, forward, premiumPerUsd } = compareStrategies(input);
  const premium = premiumPerUsd * input.amountUsd;
  const lo = input.spot * 0.8;
  const hi = input.spot * 1.2;
  const xs = Array.from({ length: count }, (_, i) => lo + ((hi - lo) * i) / (count - 1));
  return strategies.map((s) => ({
    id: s.id,
    label: s.label,
    points: xs.map((x) => ({ x, y: settle(input.side, s.id, x, input, forward, premium) })),
  }));
}

export interface ShieldInput {
  side: Side;
  amountUsd: number;
  agreedRate: number;
  premiumPct: number;
}

/** Cotización del seguro FX Shield (Link A): monto pactado ± prima. */
export function shieldQuote(input: ShieldInput) {
  const agreedMxn = input.amountUsd * input.agreedRate;
  const premiumMxn = agreedMxn * input.premiumPct;
  const protectedMxn = input.side === "export" ? agreedMxn - premiumMxn : agreedMxn + premiumMxn;
  return { agreedMxn, premiumMxn, protectedMxn };
}
