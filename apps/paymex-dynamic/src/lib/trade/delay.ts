/**
 * Retraso logístico como tiempo de paro estocástico τ (demostrativo).
 * El pago en USD vence al recibir la mercancía: τ = T + D, con D = 0 con prob. 1 − p y D ~ Exp(media) con prob. p.
 * Un retraso alarga la exposición: el riesgo ya no es S_T sino S_τ.
 */
import { forwardRate, gaussian, mulberry32, percentile } from "@/shared/lib/fx";
import { bumpVersion, verifyInvariants, type EvolutionCycle } from "@/shared/lib/evolution";

const PATHS = 4000;
const SEED = 1215;

export interface DelayRegime {
  /** Probabilidad de que el embarque sufra retraso. */
  prob: number;
  /** Media del retraso exponencial, en días. */
  meanDays: number;
}

export const CALM_PORT: DelayRegime = Object.freeze({ prob: 0.1, meanDays: 5 });
export const CONGESTED_PORT: DelayRegime = Object.freeze({ prob: 0.45, meanDays: 14 });
/** Máxima probabilidad aceptable de no llegar antes del corte navideño. */
export const MAX_MISS_PROB = 0.1;
/** Máximo ES 95 % residual sin cubrir, como fracción del pago en MXN. */
export const MAX_RESIDUAL_PCT = 0.01;

export interface DelayInput {
  usd: number;
  spot: number;
  vol: number;
  rDomestic: number;
  rForeign: number;
  /** Plazo contractual de pago, en días. */
  baseDays: number;
  regime: DelayRegime;
  /** Días de holgura entre la llegada sin retraso y el corte (negativo = ya tarde). */
  slackDays: number;
  /** Plazo cubierto con forward, en días (por defecto el plazo contractual). */
  hedgeDays?: number;
  paths?: number;
  seed?: number;
}

export interface DelayResult {
  expectedDays: number;
  p95Days: number;
  /** Pérdida 95 % sin cubrir si el pago fuera exactamente en T. */
  loss95BaseMxn: number;
  /** Pérdida 95 % sin cubrir con pago en τ. */
  loss95DelayMxn: number;
  /** ES 95 % de lo que queda sin cubrir cuando τ supera el plazo del forward. */
  residualEs95Mxn: number;
  /** P(llegar después del corte) = p · e^(−holgura/media). */
  missProb: number;
}

function validate(input: DelayInput): void {
  const { regime, baseDays, spot, vol, usd } = input;
  if (!(spot > 0) || !(vol >= 0) || !(usd >= 0) || !(baseDays > 0)) throw new Error("Parámetros de exposición inválidos");
  if (!(regime.prob >= 0 && regime.prob <= 1) || !(regime.meanDays > 0)) throw new Error("Régimen de retraso inválido");
}

export function missProbability(regime: DelayRegime, slackDays: number): number {
  if (slackDays < 0) return 1;
  return regime.prob * Math.exp(-slackDays / regime.meanDays);
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sortAsc = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);

function es95(losses: readonly number[]): number {
  const tail = sortAsc(losses).slice(Math.floor(losses.length * 0.95));
  return tail.length ? Math.max(0, mean(tail)) : 0;
}

/** Monte Carlo de una sola trayectoria por escenario: S_T → S_H → S_τ. La cobertura cubre hasta H; lo que pasa entre H y τ queda descubierto. */
export function exposureWithDelay(input: DelayInput): DelayResult {
  validate(input);
  const { usd, spot, vol, rDomestic, rForeign, baseDays, regime } = input;
  const hedgeDays = input.hedgeDays ?? baseDays;
  const paths = input.paths ?? PATHS;
  const rng = mulberry32(input.seed ?? SEED);
  const drift = rDomestic - rForeign;
  const step = (s: number, days: number) => {
    if (days <= 0) return s;
    const t = days / 365;
    return s * Math.exp((drift - 0.5 * vol * vol) * t + vol * Math.sqrt(t) * gaussian(rng));
  };
  const taus: number[] = [];
  const base: number[] = [];
  const delayed: number[] = [];
  const residual: number[] = [];
  for (let i = 0; i < paths; i += 1) {
    const extra = rng() < regime.prob ? -regime.meanDays * Math.log(1 - rng()) : 0;
    const tau = baseDays + extra;
    const sT = step(spot, baseDays);
    const hedgeEnd = Math.min(Math.max(hedgeDays, baseDays), tau);
    const sH = step(sT, hedgeEnd - baseDays);
    const sTau = step(sH, tau - hedgeEnd);
    taus.push(tau);
    base.push((sT - spot) * usd);
    delayed.push((sTau - spot) * usd);
    residual.push((sTau - sH) * usd);
  }
  return {
    expectedDays: mean(taus),
    p95Days: percentile(sortAsc(taus), 0.95),
    loss95BaseMxn: Math.max(0, percentile(sortAsc(base), 0.95)),
    loss95DelayMxn: Math.max(0, percentile(sortAsc(delayed), 0.95)),
    residualEs95Mxn: es95(residual),
    missProb: missProbability(regime, input.slackDays),
  };
}

export interface DelayCycleInput extends Omit<DelayInput, "hedgeDays" | "regime"> {
  version: string;
  /** Precio neto sin IVA y unidades: para medir el costo extra del forward en el margen. */
  netPrice: number;
  qty: number;
  /** Margen neto actual (cobertura a T). */
  netMargin: number;
}

export interface DelayCycle extends EvolutionCycle {
  before: DelayResult;
  after: DelayResult;
  hedgeDays: number;
  netMarginAfter: number;
}

/** Ciclo recursivo de C: congestión portuaria → B → Risk extiende el forward a τ₉₅ → invariantes → nueva política. */
export function portDelayCycle(input: DelayCycleInput): DelayCycle {
  const { version, netPrice, qty, netMargin, ...exposure } = input;
  const before = exposureWithDelay({ ...exposure, regime: CONGESTED_PORT });
  const hedgeDays = Math.ceil(before.p95Days);
  const after = exposureWithDelay({ ...exposure, regime: CONGESTED_PORT, hedgeDays });
  const fwd = (days: number) => forwardRate(exposure.spot, exposure.rDomestic, exposure.rForeign, days / 365);
  const extraPerUnit = qty > 0 ? ((fwd(hedgeDays) - fwd(exposure.baseDays)) * exposure.usd) / qty : 0;
  const netMarginAfter = netMargin - extraPerUnit / netPrice;
  const payableMxn = Math.max(1, exposure.usd * exposure.spot);
  const { results, allPass } = verifyInvariants([
    { id: "margin", label: "Margen neto con forward extendido", value: netMarginAfter, limit: 0, op: ">=", unit: "%" },
    { id: "arrival", label: "P(llegar después del 15 dic)", value: after.missProb, limit: MAX_MISS_PROB, op: "<=", unit: "%" },
    { id: "residual", label: "ES 95 % sin cubrir / pago", value: after.residualEs95Mxn / payableMxn, limit: MAX_RESIDUAL_PCT, op: "<=", unit: "%" },
  ]);
  const pct = (x: number) => `${(x * 100).toFixed(0)} %`;
  const mxn = (x: number) => `$${Math.round(x).toLocaleString("es-MX")} MXN`;
  return {
    deviation:
      `Señal de congestión portuaria: P(retraso) ${pct(CONGESTED_PORT.prob)}, retraso medio ${CONGESTED_PORT.meanDays} días. ` +
      `El pago vence en τ (E[τ] = ${before.expectedDays.toFixed(0)} días, τ₉₅ = ${before.p95Days.toFixed(0)}), no en ${exposure.baseDays}: ` +
      `lo descubierto entre ${exposure.baseDays} días y τ tiene ES 95 % de ${mxn(before.residualEs95Mxn)}.`,
    mutation:
      `La arista B → Risk extiende el forward de ${exposure.baseDays} a ${hedgeDays} días (τ₉₅) y suma los puntos forward extra al costo unitario. ` +
      `Si el embarque no llega a tiempo, B propone aéreo o adelantar el pedido.`,
    invariants: results,
    allPass,
    from: version,
    to: bumpVersion(version, allPass),
    before,
    after,
    hedgeDays,
    netMarginAfter,
  };
}
