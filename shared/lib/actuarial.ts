/**
 * Herramientas actuariales: principio de equivalencia, modelo de Cramér-Lundberg con reclamaciones
 * exponenciales, arrastre de volatilidad de ETF apalancados y riesgo base de una cobertura.
 */

/** Prima por principio de equivalencia: P = E[L] + margen de seguridad θ·E[L]. */
export function equivalencePremium(expectedLoss: number, theta: number): number {
  return (1 + theta) * expectedLoss;
}

/** Coeficiente de ajuste de Lundberg para reclamaciones exponenciales de media μ: R = θ / ((1+θ)μ). */
export function adjustmentCoefficient(theta: number, meanClaim: number): number {
  if (!(theta > 0)) throw new Error("El recargo de seguridad θ debe ser positivo");
  if (!(meanClaim > 0)) throw new Error("La reclamación media debe ser positiva");
  return theta / ((1 + theta) * meanClaim);
}

/** Cota de Lundberg: ψ(u) ≤ e^{−Ru}. */
export function lundbergBound(u: number, R: number): number {
  return Math.exp(-R * u);
}

/** Probabilidad de ruina exacta (reclamaciones exponenciales): ψ(u) = e^{−Ru} / (1+θ). */
export function ruinProbabilityExp(u: number, theta: number, meanClaim: number): number {
  return lundbergBound(u, adjustmentCoefficient(theta, meanClaim)) / (1 + theta);
}

/** Reserva mínima para que la cota de Lundberg no supere ε: u = −ln ε / R. */
export function reserveForRuin(epsilon: number, R: number): number {
  if (!(epsilon > 0 && epsilon < 1)) throw new Error("ε debe estar en (0, 1)");
  return -Math.log(epsilon) / R;
}

/** Arrastre de volatilidad de un ETF con apalancamiento L: −½·L(L−1)·σ²·t. */
export function volatilityDrag(leverage: number, sigma: number, years: number): number {
  return -0.5 * leverage * (leverage - 1) * sigma * sigma * years;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const std = (xs: readonly number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length);
};

export interface BasisRisk {
  /** Desviación del residuo ε = exposición + cobertura. */
  residualStd: number;
  exposureStd: number;
  /** residualStd / exposureStd: 0 = cobertura perfecta, 1 = sin cobertura. */
  ratio: number;
  /** Efectividad de cobertura: 1 − Var(ε)/Var(exposición). */
  effectiveness: number;
}

/** Riesgo base: lo que la cobertura no compensa, escenario por escenario. */
export function basisRisk(exposurePnl: readonly number[], hedgePnl: readonly number[]): BasisRisk {
  if (exposurePnl.length === 0 || exposurePnl.length !== hedgePnl.length) throw new Error("Series vacías o de distinto tamaño");
  const residual = exposurePnl.map((x, i) => x + hedgePnl[i]);
  const residualStd = std(residual);
  const exposureStd = std(exposurePnl);
  const ratio = exposureStd > 0 ? residualStd / exposureStd : 0;
  return { residualStd, exposureStd, ratio, effectiveness: 1 - ratio * ratio };
}
