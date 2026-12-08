/**
 * Motor matemático FX en el cliente (datos demostrativos).
 * Garman-Kohlhagen, forwards por diferencial de tasas, Monte Carlo GBM, VaR/ES y cadenas de Markov.
 */

export const DAYS_PER_YEAR = 365;

export type OptionType = "call" | "put";
export type Side = "export" | "import";

/** Generador pseudoaleatorio con semilla (mulberry32) para resultados reproducibles. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal estándar por Box-Muller. */
export function gaussian(rng: () => number): number {
  const u1 = Math.max(rng(), Number.EPSILON);
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** CDF normal estándar (Abramowitz-Stegun 7.1.26, error < 1.5e-7). */
export function normCdf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-z * z);
  return 0.5 * (1 + sign * erf);
}

export interface GarmanKohlhagenInput {
  spot: number;
  strike: number;
  years: number;
  vol: number;
  rDomestic: number;
  rForeign: number;
  type: OptionType;
}

/** Prima de opción FX en moneda doméstica (MXN) por unidad de moneda extranjera (USD). */
export function garmanKohlhagen(input: GarmanKohlhagenInput): number {
  const { spot, strike, years, vol, rDomestic, rForeign, type } = input;
  if (!(spot > 0) || !(strike > 0)) throw new Error("Spot y strike deben ser positivos");
  if (!(vol > 0)) throw new Error("La volatilidad debe ser positiva");
  if (years <= 0) {
    return type === "call" ? Math.max(spot - strike, 0) : Math.max(strike - spot, 0);
  }
  const sqrtT = Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (rDomestic - rForeign + (vol * vol) / 2) * years) / (vol * sqrtT);
  const d2 = d1 - vol * sqrtT;
  const dfForeign = Math.exp(-rForeign * years);
  const dfDomestic = Math.exp(-rDomestic * years);
  if (type === "call") return spot * dfForeign * normCdf(d1) - strike * dfDomestic * normCdf(d2);
  return strike * dfDomestic * normCdf(-d2) - spot * dfForeign * normCdf(-d1);
}

/** Tipo de cambio forward por paridad cubierta de tasas. */
export function forwardRate(spot: number, rDomestic: number, rForeign: number, years: number): number {
  return spot * Math.exp((rDomestic - rForeign) * years);
}

/** Percentil con interpolación lineal sobre un arreglo ya ordenado ascendente. */
export function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) throw new Error("Arreglo vacío");
  const idx = Math.min(Math.max(p, 0), 1) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export interface SimulationInput {
  spot: number;
  vol: number;
  days: number;
  paths: number;
  seed: number;
  drift?: number;
}

/** Tipos de cambio al vencimiento por GBM, ordenados ascendente. */
export function simulateTerminalRates(input: SimulationInput): number[] {
  const { spot, vol, days, paths, seed, drift = 0 } = input;
  const rng = mulberry32(seed);
  const t = days / DAYS_PER_YEAR;
  const mu = (drift - (vol * vol) / 2) * t;
  const sigma = vol * Math.sqrt(t);
  const out = Array.from({ length: paths }, () => spot * Math.exp(mu + sigma * gaussian(rng)));
  return out.sort((a, b) => a - b);
}

export interface FanPoint {
  day: number;
  p5: number;
  p50: number;
  p95: number;
}

/** Abanico de trayectorias: percentiles 5/50/95 en cada paso. */
export function simulateFan(input: SimulationInput & { steps: number }): FanPoint[] {
  const { spot, vol, days, steps, paths, seed, drift = 0 } = input;
  const rng = mulberry32(seed);
  const dt = days / steps / DAYS_PER_YEAR;
  const mu = (drift - (vol * vol) / 2) * dt;
  const sigma = vol * Math.sqrt(dt);
  let current = Array.from({ length: paths }, () => spot);
  const fan: FanPoint[] = [{ day: 0, p5: spot, p50: spot, p95: spot }];
  for (let s = 1; s <= steps; s += 1) {
    current = current.map((x) => x * Math.exp(mu + sigma * gaussian(rng)));
    const sorted = [...current].sort((a, b) => a - b);
    fan.push({
      day: Math.round((days * s) / steps),
      p5: percentile(sorted, 0.05),
      p50: percentile(sorted, 0.5),
      p95: percentile(sorted, 0.95),
    });
  }
  return fan;
}

/**
 * VaR y Expected Shortfall al 95 % de una posición sin cubrir.
 * Exportador: values = MXN recibidos (pérdida si bajan). Importador: values = MXN pagados (pérdida si suben).
 */
export function lossStats(values: readonly number[], reference: number, side: Side): { var95: number; es95: number } {
  const losses = values
    .map((v) => (side === "export" ? reference - v : v - reference))
    .sort((a, b) => a - b);
  const var95 = Math.max(percentile(losses, 0.95), 0);
  const tail = losses.filter((l) => l >= percentile(losses, 0.95));
  const es95 = Math.max(tail.reduce((a, b) => a + b, 0) / tail.length, 0);
  return { var95, es95 };
}

/** Un paso de una cadena de Markov: dist · M. */
export function markovStep(dist: readonly number[], matrix: readonly (readonly number[])[]): number[] {
  return matrix[0].map((_, j) => dist.reduce((acc, p, i) => acc + p * matrix[i][j], 0));
}

/** Distribución estacionaria por iteración de potencias. */
export function stationaryDistribution(matrix: readonly (readonly number[])[], iterations = 500): number[] {
  let dist = matrix.map(() => 1 / matrix.length);
  for (let i = 0; i < iterations; i += 1) dist = markovStep(dist, matrix);
  return dist;
}
