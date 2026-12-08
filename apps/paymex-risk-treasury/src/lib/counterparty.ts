/**
 * Riesgo de contraparte (Teorema B.3): PD con actualización bayesiana Beta-Binomial y CVA simplificado.
 * Contrapartes descritas solo por tipo; ningún nombre real. Valores demostrativos.
 */

export interface Counterparty {
  id: string;
  type: string;
  /** Prior Beta(α, β) de la probabilidad de incumplimiento anual. */
  alpha: number;
  beta: number;
  lgd: number;
}

export const COUNTERPARTIES: readonly Counterparty[] = Object.freeze([
  { id: "t1", type: "Banco Tier-1 (tipo)", alpha: 1, beta: 499, lgd: 0.6 },
  { id: "t2", type: "Banco regional (tipo)", alpha: 2, beta: 398, lgd: 0.6 },
  { id: "t3", type: "Intermediario autorizado (tipo)", alpha: 3, beta: 297, lgd: 0.65 },
]);

export interface Evidence {
  /** Señales de estrés crediticio observadas (p. ej. ampliación de spreads, rebaja de calificación). */
  stress: number;
  /** Observaciones totales del periodo. */
  observations: number;
}

/** Posterior Beta-Binomial: p(θ|D) ∝ p(D|θ)·p(θ). Devuelve los nuevos parámetros y la media. */
export function updatePd(alpha: number, beta: number, e: Evidence): { alpha: number; beta: number; mean: number } {
  if (e.stress < 0 || e.observations < e.stress) throw new Error("Evidencia inválida");
  const a = alpha + e.stress;
  const b = beta + (e.observations - e.stress);
  return { alpha: a, beta: b, mean: a / (a + b) };
}

/** Exposición positiva esperada de un forward ≈ 0.4·σ·√T·N (aproximación normal). */
export function expectedExposure(notionalMxn: number, vol: number, years: number): number {
  return 0.4 * vol * Math.sqrt(years) * notionalMxn;
}

/** CVA ≈ LGD · PD(T) · EPE, con PD(T) = 1 − (1 − PD anual)^T. */
export function cva(epe: number, pdAnnual: number, lgd: number, years: number): number {
  const pdT = 1 - (1 - pdAnnual) ** years;
  return lgd * pdT * epe;
}

export interface QuoteCheck {
  counterparty: Counterparty;
  pd: number;
  cvaMxn: number;
  cvaBps: number;
  blocked: boolean;
}

/** FX-08: bloquea cotizaciones cuyo CVA supere el umbral de gobernanza (en puntos base del nocional). */
export function checkQuotes(
  notionalMxn: number,
  vol: number,
  years: number,
  thresholdBps: number,
  evidence: Record<string, Evidence>,
): QuoteCheck[] {
  const epe = expectedExposure(notionalMxn, vol, years);
  return COUNTERPARTIES.map((c) => {
    const post = updatePd(c.alpha, c.beta, evidence[c.id] ?? { stress: 0, observations: 0 });
    const value = cva(epe, post.mean, c.lgd, years);
    const bps = (value / notionalMxn) * 10_000;
    return { counterparty: c, pd: post.mean, cvaMxn: value, cvaBps: bps, blocked: bps > thresholdBps };
  });
}

/** Evidencia que inyecta FX-05 ante una alerta macro (demostrativa). */
export const MACRO_ALERT_EVIDENCE: Record<string, Evidence> = Object.freeze({
  t1: { stress: 0, observations: 40 },
  t2: { stress: 1, observations: 40 },
  t3: { stress: 9, observations: 40 },
});
