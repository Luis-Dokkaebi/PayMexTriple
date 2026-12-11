/** Backtesting de VaR (Kupiec POF) y de Expected Shortfall (Acerbi-Szekely Z2). */
import { gaussian, mulberry32 } from "./fx";

/** Valor crítico de χ² con 1 grado de libertad al 95 %. */
export const CHI2_1_95 = 3.841;
/** Umbral de referencia de Z2 al 5 % de significancia (Acerbi y Szekely, 2014). */
export const Z2_THRESHOLD = 0.7;
const TRADING_DAYS = 252;
const Z_95 = 1.6448536;
const PHI_Z_95 = Math.exp(-(Z_95 * Z_95) / 2) / Math.sqrt(2 * Math.PI);

const xlogy = (x: number, y: number) => (x === 0 ? 0 : x * Math.log(y));

export interface KupiecResult {
  lr: number;
  expected: number;
  exceptions: number;
  reject: boolean;
}

/** Prueba de proporción de fallas de Kupiec: ¿la frecuencia de excepciones coincide con p? */
export function kupiecPof(n: number, exceptions: number, p: number): KupiecResult {
  if (!(n > 0) || exceptions < 0 || exceptions > n) throw new Error("Datos de backtesting inválidos");
  const phat = exceptions / n;
  const logNull = xlogy(n - exceptions, 1 - p) + xlogy(exceptions, p);
  const logAlt = xlogy(n - exceptions, 1 - phat) + xlogy(exceptions, phat);
  const lr = -2 * (logNull - logAlt);
  return { lr, expected: n * p, exceptions, reject: lr > CHI2_1_95 };
}

/** Z2 de Acerbi-Szekely con pérdidas positivas: Σ L·1{L>VaR} / (T·α·ES) − 1. Cerca de 0 si el ES es correcto. */
export function acerbiSzekelyZ2(losses: readonly number[], vars: readonly number[], ess: readonly number[], alpha: number): number {
  const T = losses.length;
  const sum = losses.reduce((acc, l, t) => acc + (l > vars[t] ? l / ess[t] : 0), 0);
  return sum / (T * alpha) - 1;
}

export interface BacktestInput {
  modelVol: number;
  realizedVol: number;
  days: number;
  notional: number;
  seed: number;
}

export interface BacktestResult {
  var95: number;
  es95: number;
  losses: number[];
  kupiec: KupiecResult;
  z2: number;
  z2Reject: boolean;
}

/** Backtest fuera de muestra: el modelo pronostica VaR/ES 95 % diarios y el mercado realiza otra volatilidad. */
export function backtestVar(input: BacktestInput): BacktestResult {
  const dailyModel = (input.modelVol / Math.sqrt(TRADING_DAYS)) * input.notional;
  const dailyReal = input.realizedVol / Math.sqrt(TRADING_DAYS);
  const var95 = Z_95 * dailyModel;
  const es95 = (PHI_Z_95 / 0.05) * dailyModel;
  const rng = mulberry32(input.seed);
  const losses = Array.from({ length: input.days }, () => -input.notional * dailyReal * gaussian(rng));
  const exceptions = losses.filter((l) => l > var95).length;
  const z2 = acerbiSzekelyZ2(losses, losses.map(() => var95), losses.map(() => es95), 0.05);
  return { var95, es95, losses, kupiec: kupiecPof(input.days, exceptions, 0.05), z2, z2Reject: z2 > Z2_THRESHOLD };
}
