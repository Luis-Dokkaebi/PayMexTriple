/**
 * Motor cuantitativo del Link A (demostrativo).
 * Cobertura sintética de un exportador con tres patas: permuta/forward sintético, ETF inverso de USD/MXN
 * y posición en el commodity subyacente (cross-hedge por beta). Incluye estimador de Hurst y exponente
 * de Lyapunov de un modelo de juguete para el panel matemático.
 */
import { DAYS_PER_YEAR, gaussian, mulberry32 } from "@/shared/lib/fx";

export type AssetId = "petroleo" | "acero" | "agro" | "manufactura";

export interface Asset {
  id: AssetId;
  label: string;
  /** Rendimiento del subyacente por cada 1 % de movimiento del USD/MXN (demostrativo). */
  beta: number;
}

export const ASSETS: readonly Asset[] = Object.freeze([
  { id: "petroleo", label: "Petróleo", beta: -1.1 },
  { id: "acero", label: "Acero", beta: -0.5 },
  { id: "agro", label: "Agroindustria", beta: -0.35 },
  { id: "manufactura", label: "Manufactura (índice)", beta: -0.2 },
]);

export type LegId = "swap" | "inverseEtf" | "commodity";

export const LEG_LABELS: Record<LegId, string> = {
  swap: "Permuta / forward sintético",
  inverseEtf: "ETF inverso USD/MXN (−1x)",
  commodity: "Posición en commodity",
};

/** Peso base de cada pata; se normaliza entre las patas activas. */
const BASE_WEIGHTS: Record<LegId, number> = { swap: 0.5, inverseEtf: 0.3, commodity: 0.2 };
const ETF_FEE_ANNUAL = 0.0095;
const TRANSACTION_COST = 0.001;

export interface SyntheticInput {
  amountUsd: number;
  days: number;
  s0: number;
  sT: number;
  asset: AssetId;
  legs: Record<LegId, boolean>;
  /** Proporción de la factura cubierta (1 = 100 %). */
  hedgeRatio: number;
  /** Fracción de la correlación histórica que se cumple al vencimiento (1 = se cumple, 0 = se rompe). */
  correlationRealized: number;
  vol: number;
  rDomestic: number;
  rForeign: number;
}

export const DEFAULT_SYNTHETIC: SyntheticInput = Object.freeze({
  amountUsd: 1_000_000,
  days: 60,
  s0: 19.6,
  sT: 17,
  asset: "petroleo",
  legs: { swap: true, inverseEtf: true, commodity: true },
  hedgeRatio: 1,
  correlationRealized: 1,
  vol: 0.12,
  rDomestic: 0.09,
  rForeign: 0.04,
}) as SyntheticInput;

export interface LegResult {
  id: LegId;
  label: string;
  weight: number;
  payoffMxn: number;
  detail: string;
}

export interface SyntheticResult {
  agreedMxn: number;
  unhedgedMxn: number;
  unhedgedLossMxn: number;
  legs: LegResult[];
  costsMxn: number;
  hedgedMxn: number;
  /** hedged − agreed: positivo = excedente; negativo = déficit. */
  surplusMxn: number;
  conserved: boolean;
  forward: number;
  etfDragPct: number;
  commodityMovePct: number;
}

export function legWeights(legs: Record<LegId, boolean>, hedgeRatio: number): Record<LegId, number> {
  const active = (Object.keys(BASE_WEIGHTS) as LegId[]).filter((k) => legs[k]);
  const total = active.reduce((a, k) => a + BASE_WEIGHTS[k], 0);
  return {
    swap: legs.swap ? (BASE_WEIGHTS.swap / total) * hedgeRatio : 0,
    inverseEtf: legs.inverseEtf ? (BASE_WEIGHTS.inverseEtf / total) * hedgeRatio : 0,
    commodity: legs.commodity ? (BASE_WEIGHTS.commodity / total) * hedgeRatio : 0,
  };
}

export function syntheticHedge(input: SyntheticInput): SyntheticResult {
  const { amountUsd: q, s0, sT } = input;
  if (!(q > 0 && s0 > 0 && sT > 0 && input.days > 0)) throw new Error("Monto, plazo y tipos de cambio deben ser positivos");
  const t = input.days / DAYS_PER_YEAR;
  const asset = ASSETS.find((a) => a.id === input.asset) ?? ASSETS[0];
  const w = legWeights(input.legs, input.hedgeRatio);
  const fxReturn = sT / s0 - 1;
  const forward = s0 * Math.exp((input.rDomestic - input.rForeign) * t);
  // Erosión por rebalanceo diario de un ETF −1x ≈ σ²·T, más comisión anual.
  const etfDrag = input.vol * input.vol * t + ETF_FEE_ANNUAL * t;
  // Dirección: largo si el commodity sube cuando el dólar baja (beta < 0).
  const direction = asset.beta < 0 ? 1 : -1;
  const commodityMove = asset.beta * fxReturn * input.correlationRealized;

  const allLegs: LegResult[] = [
    {
      id: "swap",
      label: LEG_LABELS.swap,
      weight: w.swap,
      payoffMxn: w.swap * q * (forward - sT),
      detail: `vende USD a ${forward.toFixed(4)} (forward)`,
    },
    {
      id: "inverseEtf",
      label: LEG_LABELS.inverseEtf,
      weight: w.inverseEtf,
      payoffMxn: w.inverseEtf * q * s0 * (-fxReturn - etfDrag),
      detail: `erosión ${(etfDrag * 100).toFixed(2)} %`,
    },
    {
      id: "commodity",
      label: `${LEG_LABELS.commodity} · ${asset.label} (${direction > 0 ? "larga" : "corta"})`,
      weight: w.commodity,
      payoffMxn: (w.commodity * q * s0 * direction * commodityMove) / Math.abs(asset.beta),
      detail: `${asset.label} ${commodityMove >= 0 ? "+" : ""}${(commodityMove * 100).toFixed(1)} %`,
    },
  ];
  const legs = allLegs.filter((l) => l.weight > 0);

  const costsMxn = legs.reduce((a, l) => a + l.weight * q * s0 * TRANSACTION_COST, 0);
  const agreedMxn = q * s0;
  const unhedgedMxn = q * sT;
  const hedgedMxn = unhedgedMxn + legs.reduce((a, l) => a + l.payoffMxn, 0) - costsMxn;
  const surplusMxn = hedgedMxn - agreedMxn;
  return {
    agreedMxn,
    unhedgedMxn,
    unhedgedLossMxn: unhedgedMxn - agreedMxn,
    legs,
    costsMxn,
    hedgedMxn,
    surplusMxn,
    conserved: surplusMxn >= -agreedMxn * 0.001,
    forward,
    etfDragPct: etfDrag,
    commodityMovePct: commodityMove,
  };
}

/** Valor al vencimiento (sin cobertura y con motor) en un rango de tipos de cambio. */
export function synthCurve(input: SyntheticInput, lo: number, hi: number, n = 41) {
  return Array.from({ length: n }, (_, i) => {
    const sT = lo + ((hi - lo) * i) / (n - 1);
    const r = syntheticHedge({ ...input, sT });
    return { sT, unhedged: r.unhedgedMxn, hedged: r.hedgedMxn };
  });
}

/** Trayectoria de ruido gaussiano fraccional acumulado (Cholesky exacto). */
export function fbmPath(hurst: number, n: number, seed: number): number[] {
  if (!(hurst > 0 && hurst < 1)) throw new Error("H debe estar en (0, 1)");
  const gamma = (k: number) => 0.5 * (Math.abs(k + 1) ** (2 * hurst) - 2 * Math.abs(k) ** (2 * hurst) + Math.abs(k - 1) ** (2 * hurst));
  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let sum = gamma(i - j);
      for (let k = 0; k < j; k += 1) sum -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(Math.max(sum, 1e-12)) : sum / L[j][j];
    }
  }
  const rng = mulberry32(seed);
  const z = Array.from({ length: n }, () => gaussian(rng));
  const noise = L.map((row) => row.reduce((acc, v, k) => acc + v * z[k], 0));
  const path: number[] = [];
  noise.reduce((acc, x) => {
    path.push(acc + x);
    return acc + x;
  }, 0);
  return path;
}

/** Estimador de Hurst por variograma: E|X(t+m) − X(t)|² ∝ m^{2H}. */
export function estimateHurst(path: readonly number[], maxLag = 16): number {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let m = 1; m <= maxLag; m += 1) {
    let s = 0;
    for (let t = 0; t + m < path.length; t += 1) s += (path[t + m] - path[t]) ** 2;
    xs.push(Math.log(m));
    ys.push(Math.log(s / (path.length - m)));
  }
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return slope / 2;
}

/** Exponente de Lyapunov exacto del mapa logístico x→r·x·(1−x): promedio de log|r(1−2x)|. */
export function lyapunovLogistic(r: number, n = 4000, x0 = 0.31): number {
  let x = x0;
  let sum = 0;
  const burn = 200;
  for (let i = 0; i < n + burn; i += 1) {
    x = r * x * (1 - x);
    if (i >= burn) sum += Math.log(Math.max(Math.abs(r * (1 - 2 * x)), 1e-12));
  }
  return sum / n;
}
