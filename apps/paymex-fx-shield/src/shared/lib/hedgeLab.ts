/**
 * Laboratorio de coberturas (Inciso B): sin cobertura, forward, opción, collar y factoraje,
 * distribución Monte Carlo, CVaR (Expected Shortfall) y mezcla óptima tipo Rockafellar-Uryasev
 * por búsqueda en rejilla. Datos demostrativos: no son cotizaciones.
 */
import { DAYS_PER_YEAR, garmanKohlhagen, percentile, simulateTerminalRates, type Side } from "./fx";
import { DEFAULT_HEDGE_INPUT, resolveForward, type HedgeInput } from "./hedge";

export interface LabInput extends HedgeInput {
  /** Strike del put del collar (piso). */
  putStrike: number;
  /** Strike del call del collar (techo). */
  callStrike: number;
  /** Porcentaje anticipado por el factoraje (0–1). */
  factoringAdvance: number;
  /** Tasa anual de descuento del factoraje. */
  factoringRate: number;
}

export const DEFAULT_LAB_INPUT: LabInput = Object.freeze({
  ...DEFAULT_HEDGE_INPUT,
  amountUsd: 250000,
  putStrike: 18.7,
  callStrike: 19.75,
  factoringAdvance: 0.9,
  factoringRate: 0.16,
});

export type LabStrategyId = "none" | "forward" | "option" | "collar" | "factoring";

export interface LabStrategy {
  id: LabStrategyId;
  label: string;
  applicable: boolean;
  /** Exportador: MXN recibidos por trayectoria. Importador: MXN pagados. */
  values: number[];
  mean: number;
  p5: number;
  p50: number;
  p95: number;
  var95: number;
  es95: number;
  /** Costo de la protección en MXN (prima neta o descuento). */
  costMxn: number;
}

export interface LabAnalysis {
  forward: number;
  years: number;
  premiums: { option: number; collar: number };
  reference: number;
  terminal: number[];
  strategies: LabStrategy[];
}

const PATHS = 4000;
const SEED = 89;

/** VaR y CVaR (Expected Shortfall) de un vector de pérdidas. */
export function cvar(losses: readonly number[], alpha = 0.95): { var: number; es: number } {
  if (losses.length === 0) throw new Error("Sin pérdidas que evaluar");
  const sorted = [...losses].sort((a, b) => a - b);
  const v = percentile(sorted, alpha);
  const tail = sorted.filter((l) => l >= v);
  return { var: v, es: tail.reduce((a, b) => a + b, 0) / tail.length };
}

function gk(input: HedgeInput, strike: number, type: "call" | "put"): number {
  return garmanKohlhagen({
    spot: input.spot,
    strike,
    years: input.days / DAYS_PER_YEAR,
    vol: input.vol,
    rDomestic: input.rDomestic,
    rForeign: input.rForeign,
    type,
  });
}

function bisect(f: (x: number) => number, lo: number, hi: number): number {
  let a = lo;
  let b = hi;
  for (let i = 0; i < 80; i += 1) {
    const m = (a + b) / 2;
    if (f(a) * f(m) <= 0) b = m;
    else a = m;
  }
  return (a + b) / 2;
}

/**
 * Collar de costo cero. Exportador: compra put en `protectStrike` y vende call al strike que iguala primas.
 * Importador: compra call en `protectStrike` y vende put al strike que iguala primas.
 */
export function zeroCostCollar(input: HedgeInput, protectStrike: number): { putStrike: number; callStrike: number } {
  if (input.side === "export") {
    const put = gk(input, protectStrike, "put");
    const k2 = bisect((k) => gk(input, k, "call") - put, protectStrike, input.spot * 3);
    return { putStrike: protectStrike, callStrike: k2 };
  }
  const call = gk(input, protectStrike, "call");
  const k1 = bisect((k) => gk(input, k, "put") - call, input.spot * 0.3, protectStrike);
  return { putStrike: k1, callStrike: protectStrike };
}

interface Ctx {
  side: Side;
  forward: number;
  strike: number;
  k1: number;
  k2: number;
  pOption: number;
  pCollar: number;
  factorNow: number;
  advance: number;
}

/** Liquidación por USD según estrategia y tipo de cambio al vencimiento. */
function settlePerUsd(id: LabStrategyId, s: number, c: Ctx): number {
  switch (id) {
    case "forward":
      return c.forward;
    case "option":
      return c.side === "export" ? Math.max(s, c.strike) - c.pOption : Math.min(s, c.strike) + c.pOption;
    case "collar":
      return c.side === "export" ? Math.min(Math.max(s, c.k1), c.k2) - c.pCollar : Math.min(Math.max(s, c.k1), c.k2) + c.pCollar;
    case "factoring":
      return c.side === "export" ? c.factorNow + (1 - c.advance) * s : s;
    default:
      return s;
  }
}

function buildCtx(input: LabInput): Ctx {
  const years = input.days / DAYS_PER_YEAR;
  const isExport = input.side === "export";
  const pOption = gk(input, input.strike, isExport ? "put" : "call");
  const pCollar = isExport
    ? gk(input, input.putStrike, "put") - gk(input, input.callStrike, "call")
    : gk(input, input.callStrike, "call") - gk(input, input.putStrike, "put");
  return {
    side: input.side,
    forward: resolveForward(input),
    strike: input.strike,
    k1: input.putStrike,
    k2: input.callStrike,
    pOption,
    pCollar,
    advance: input.factoringAdvance,
    factorNow: input.factoringAdvance * input.spot * (1 - input.factoringRate * years),
  };
}

function validate(input: LabInput): void {
  const fields: [string, number][] = [
    ["monto", input.amountUsd],
    ["tipo de cambio", input.spot],
    ["plazo", input.days],
    ["volatilidad", input.vol],
    ["strike", input.strike],
    ["piso del collar", input.putStrike],
    ["techo del collar", input.callStrike],
  ];
  const bad = fields.find(([, v]) => !(Number.isFinite(v) && v > 0));
  if (bad) throw new Error(`El campo ${bad[0]} debe ser un número positivo`);
  if (input.putStrike >= input.callStrike) throw new Error("El piso del collar debe ser menor que el techo");
  if (!(input.factoringAdvance >= 0 && input.factoringAdvance <= 1)) throw new Error("El anticipo del factoraje va de 0 % a 100 %");
}

const LABELS: Record<LabStrategyId, string> = {
  none: "Sin cobertura",
  forward: "Forward",
  option: "Opción",
  collar: "Collar",
  factoring: "Factoraje",
};

function lossOf(side: Side, value: number, reference: number): number {
  return side === "export" ? reference - value : value - reference;
}

export function labAnalysis(input: LabInput, paths = PATHS): LabAnalysis {
  validate(input);
  const ctx = buildCtx(input);
  const a = input.amountUsd;
  const reference = a * input.spot;
  const terminal = simulateTerminalRates({ spot: input.spot, vol: input.vol, days: input.days, paths, seed: SEED });
  const years = input.days / DAYS_PER_YEAR;
  const ids: LabStrategyId[] = ["none", "forward", "option", "collar", "factoring"];

  const strategies = ids.map((id): LabStrategy => {
    const values = terminal.map((s) => a * settlePerUsd(id, s, ctx));
    const sorted = [...values].sort((x, y) => x - y);
    const risk = cvar(values.map((v) => lossOf(input.side, v, reference)));
    const costMxn =
      id === "option"
        ? ctx.pOption * a
        : id === "collar"
          ? ctx.pCollar * a
          : id === "factoring"
            ? input.factoringAdvance * a * input.spot * input.factoringRate * years
            : id === "forward"
              ? lossOf(input.side, ctx.forward * a, reference)
              : 0;
    return {
      id,
      label: LABELS[id],
      applicable: !(id === "factoring" && input.side === "import"),
      values,
      mean: values.reduce((x, y) => x + y, 0) / values.length,
      p5: percentile(sorted, 0.05),
      p50: percentile(sorted, 0.5),
      p95: percentile(sorted, 0.95),
      var95: Math.max(risk.var, 0),
      es95: Math.max(risk.es, 0),
      costMxn,
    };
  });

  return { forward: ctx.forward, years, premiums: { option: ctx.pOption, collar: ctx.pCollar }, reference, terminal, strategies };
}

export interface MixConstraints {
  /** Máximo de la factura cubierta con forward (línea de crédito con el banco). */
  maxForward: number;
  /** Presupuesto máximo de prima neta en MXN. */
  premiumBudgetMxn: number;
  step?: number;
}

export interface MixResult {
  weights: { forward: number; collar: number; option: number; none: number };
  es95: number;
  var95: number;
  costMxn: number;
  evaluated: number;
}

/**
 * Mezcla que minimiza CVaR95 (Rockafellar-Uryasev) sujeta a línea de crédito y presupuesto de prima.
 * Búsqueda exhaustiva en rejilla: el problema es convexo, la rejilla basta para presentarlo.
 */
/** Quita el ruido de punto flotante de los pesos de la rejilla (0.6000000000000001 → 0.6). */
const roundWeight = (w: number): number => Math.round(w * 1e9) / 1e9;

export function optimizeMix(input: LabInput, constraints: MixConstraints, paths = 2000): MixResult {
  validate(input);
  const step = constraints.step ?? 0.1;
  const ctx = buildCtx(input);
  const a = input.amountUsd;
  const reference = a * input.spot;
  const terminal = simulateTerminalRates({ spot: input.spot, vol: input.vol, days: input.days, paths, seed: SEED });
  const legs = {
    forward: terminal.map((s) => settlePerUsd("forward", s, ctx)),
    collar: terminal.map((s) => settlePerUsd("collar", s, ctx)),
    option: terminal.map((s) => settlePerUsd("option", s, ctx)),
    none: terminal,
  };
  const n = Math.round(1 / step);
  let best: MixResult | null = null;
  let evaluated = 0;
  for (let f = 0; f <= n; f += 1) {
    const wf = roundWeight(f * step);
    if (wf > constraints.maxForward + 1e-9) break;
    for (let c = 0; c <= n - f; c += 1) {
      for (let o = 0; o <= n - f - c; o += 1) {
        const wc = roundWeight(c * step);
        const wo = roundWeight(o * step);
        const cost = a * (wc * ctx.pCollar + wo * ctx.pOption);
        if (cost > constraints.premiumBudgetMxn + 1e-6) continue;
        const wn = roundWeight(Math.max(0, 1 - wf - wc - wo));
        const losses = terminal.map((_, i) =>
          lossOf(input.side, a * (wf * legs.forward[i] + wc * legs.collar[i] + wo * legs.option[i] + wn * legs.none[i]), reference),
        );
        const r = cvar(losses);
        evaluated += 1;
        const better = !best || r.es < best.es95 - 1e-6 || (Math.abs(r.es - best.es95) <= 1e-6 && cost < best.costMxn);
        if (better) best = { weights: { forward: wf, collar: wc, option: wo, none: wn }, es95: Math.max(r.es, 0), var95: Math.max(r.var, 0), costMxn: cost, evaluated: 0 };
      }
    }
  }
  if (!best) throw new Error("Ninguna mezcla cabe en el presupuesto");
  return { ...best, evaluated };
}

/** Histograma con `bins` cubetas entre min y max. */
export function histogram(values: readonly number[], min: number, max: number, bins: number): { x: number; count: number }[] {
  const width = (max - min) / bins || 1;
  const counts = Array.from({ length: bins }, () => 0);
  values.forEach((v) => {
    const i = Math.min(bins - 1, Math.max(0, Math.floor((v - min) / width)));
    counts[i] += 1;
  });
  return counts.map((count, i) => ({ x: min + width * (i + 0.5), count }));
}

/** Resultado en MXN de una estrategia si el tipo de cambio al vencimiento es `sT` (para el Teorema B.1). */
export function settleAt(input: LabInput, id: LabStrategyId, sT: number): number {
  validate(input);
  return input.amountUsd * settlePerUsd(id, sT, buildCtx(input));
}
