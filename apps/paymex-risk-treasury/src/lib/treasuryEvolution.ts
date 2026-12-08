/** Ciclo recursivo de B: el backtest fuera de muestra detecta la desviación, FX-04/06 mutan y FX-08 verifica invariantes. */
import { backtestVar, CHI2_1_95, type BacktestResult } from "@/shared/lib/backtest";
import { bumpVersion, verifyInvariants, type EvolutionCycle } from "@/shared/lib/evolution";
import { DEFAULT_LAB_INPUT, optimizeMix, type MixResult } from "@/shared/lib/hedgeLab";
import { checkQuotes, MACRO_ALERT_EVIDENCE, type QuoteCheck } from "./counterparty";

export const MODEL_VOL = 0.12;
export const ALERT_VOL = 0.2;
export const CVA_THRESHOLD_BPS = 1;
export const CREDIT_LINE = 0.6;
export const PREMIUM_BUDGET_MXN = 60_000;
/** Límite de apetito de riesgo: CVaR 95 % de la mezcla ≤ 0.5 % del nocional. */
export const CVAR_LIMIT_PCT = 0.005;
const BACKTEST_DAYS = 250;
const BACKTEST_SEED = 11;
const YEARS = DEFAULT_LAB_INPUT.days / 365;
export const NOTIONAL_MXN = DEFAULT_LAB_INPUT.amountUsd * DEFAULT_LAB_INPUT.spot;

export interface TreasuryCycle extends EvolutionCycle {
  backtestBefore: BacktestResult;
  backtestAfter: BacktestResult;
  mixBefore: MixResult;
  mixAfter: MixResult;
  quotes: QuoteCheck[];
}

const pct = (x: number) => `${Math.round(x * 100)} %`;
const mxn = (x: number) => `$${Math.round(x).toLocaleString("es-MX")} MXN`;

function mixFor(vol: number): MixResult {
  return optimizeMix({ ...DEFAULT_LAB_INPUT, vol }, { maxForward: CREDIT_LINE, premiumBudgetMxn: PREMIUM_BUDGET_MXN });
}

export function backtestAt(modelVol: number, realizedVol: number): BacktestResult {
  return backtestVar({ modelVol, realizedVol, days: BACKTEST_DAYS, notional: NOTIONAL_MXN, seed: BACKTEST_SEED });
}

/** Alerta macro: el mercado realiza 20 % de volatilidad mientras el modelo sigue en 12 %. */
export function macroCycle(version: string): TreasuryCycle {
  const backtestBefore = backtestAt(MODEL_VOL, ALERT_VOL);
  const backtestAfter = backtestAt(ALERT_VOL, ALERT_VOL);
  const mixBefore = mixFor(MODEL_VOL);
  const mixAfter = mixFor(ALERT_VOL);
  const quotes = checkQuotes(NOTIONAL_MXN, ALERT_VOL, YEARS, CVA_THRESHOLD_BPS, MACRO_ALERT_EVIDENCE);
  const enabled = quotes.filter((q) => !q.blocked);
  const blocked = quotes.filter((q) => q.blocked);
  const { results, allPass } = verifyInvariants([
    { id: "kupiec", label: "Kupiec LR del modelo recalibrado", value: backtestAfter.kupiec.lr, limit: CHI2_1_95, op: "<=" },
    { id: "cvar", label: "CVaR 95 % de la mezcla / nocional", value: mixAfter.es95 / NOTIONAL_MXN, limit: CVAR_LIMIT_PCT, op: "<=", unit: "%" },
    { id: "cva", label: "CVA máximo de contrapartes habilitadas (pb)", value: Math.max(0, ...enabled.map((q) => q.cvaBps)), limit: CVA_THRESHOLD_BPS, op: "<=" },
    { id: "line", label: "Forward / línea de crédito", value: mixAfter.weights.forward, limit: CREDIT_LINE, op: "<=", unit: "%" },
  ]);
  const bt = backtestBefore;
  return {
    deviation:
      `FX-03 backtest fuera de muestra (${BACKTEST_DAYS} días): ${bt.kupiec.exceptions} excepciones del VaR 95 % vs ${bt.kupiec.expected.toFixed(1)} esperadas. ` +
      `Kupiec LR = ${bt.kupiec.lr.toFixed(1)} > ${CHI2_1_95}; Acerbi-Szekely Z2 = ${bt.z2.toFixed(2)} > 0.70. El modelo subestima la cola.`,
    mutation:
      `FX-05 → FX-04 recalibra σ ${pct(MODEL_VOL)} → ${pct(ALERT_VOL)}. FX-06 cambia la ponderación mínima-CVaR: forward ${pct(mixBefore.weights.forward)} → ${pct(mixAfter.weights.forward)}, ` +
      `collar ${pct(mixBefore.weights.collar)} → ${pct(mixAfter.weights.collar)}, opción ${pct(mixBefore.weights.option)} → ${pct(mixAfter.weights.option)} (CVaR 95 % ${mxn(mixAfter.es95)}). ` +
      `FX-08 bloquea ${blocked.map((q) => q.counterparty.type).join(", ") || "ninguna contraparte"}.`,
    invariants: results,
    allPass,
    from: version,
    to: bumpVersion(version, allPass),
    backtestBefore,
    backtestAfter,
    mixBefore,
    mixAfter,
    quotes,
  };
}
