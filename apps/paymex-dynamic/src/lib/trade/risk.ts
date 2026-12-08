/** Exposición cambiaria del importador y poda de proveedores lentos (demostrativo). */
import { forwardRate, garmanKohlhagen, percentile, simulateTerminalRates } from "@/shared/lib/fx";

const DAY_MS = 86_400_000;
const PATHS = 3000;
const SEED = 2026;

export interface ExposureInput {
  usd: number;
  spot: number;
  vol: number;
  rDomestic: number;
  rForeign: number;
  horizons: readonly number[];
}

export interface ExposurePoint {
  days: number;
  /** Pérdida al 95 % si el dólar sube antes de pagar (MXN). */
  loss95Mxn: number;
  /** Costo de fijar hoy con forward: puntos forward × monto (MXN). */
  forwardCostMxn: number;
  /** Prima de un call ATM (derecho a comprar USD al spot de hoy), MXN. */
  optionCostMxn: number;
}

export function exposureProfile(input: ExposureInput): ExposurePoint[] {
  const { usd, spot, vol, rDomestic, rForeign } = input;
  return input.horizons.map((days) => {
    if (!(usd > 0)) return { days, loss95Mxn: 0, forwardCostMxn: 0, optionCostMxn: 0 };
    const years = days / 365;
    const rates = simulateTerminalRates({ spot, vol, days, paths: PATHS, seed: SEED + days, drift: rDomestic - rForeign });
    const p95 = percentile(rates, 0.95);
    const premium = garmanKohlhagen({ spot, strike: spot, years, vol, rDomestic, rForeign, type: "call" });
    return {
      days,
      loss95Mxn: Math.max(0, (p95 - spot) * usd),
      forwardCostMxn: (forwardRate(spot, rDomestic, rForeign, years) - spot) * usd,
      optionCostMxn: premium * usd,
    };
  });
}

/** Fecha límite para vender en Navidad: 15 de diciembre del año del pedido. */
export function christmasCutoff(orderDate: Date): Date {
  return new Date(Date.UTC(orderDate.getUTCFullYear(), 11, 15));
}

export interface PruneResult {
  id: string;
  arrival: Date;
  pruned: boolean;
}

/** Autoevolución: poda a los proveedores cuya fabricación + tránsito no llega antes del corte. */
export function pruneSlow(
  suppliers: readonly { id: string; leadDays: number }[],
  orderDate: Date,
  transitDays: number,
  cutoff: Date,
): PruneResult[] {
  return suppliers.map((s) => {
    const arrival = new Date(orderDate.getTime() + (s.leadDays + transitDays) * DAY_MS);
    return { id: s.id, arrival, pruned: arrival > cutoff };
  });
}
