import { describe, expect, test } from "vitest";
import { actuarialLab, DEFAULT_SYNTHETIC, estimateHurst, evolvedWeights, evolveOnCorrelationBreak, fbmPath, legWeights, lyapunovLogistic, synthCurve, syntheticHedge } from "./quant";

const base = { ...DEFAULT_SYNTHETIC, legs: { ...DEFAULT_SYNTHETIC.legs } };

describe("syntheticHedge", () => {
  test("unhedged loss for USD 1M from 19.60 to 17.00 is −$2.6M MXN", () => {
    const r = syntheticHedge(base);
    expect(r.unhedgedLossMxn).toBeCloseTo(-2_600_000, 6);
  });

  test("full swap hedge conserves value plus forward carry", () => {
    const r = syntheticHedge({ ...base, legs: { swap: true, inverseEtf: false, commodity: false } });
    const expected = base.amountUsd * r.forward - r.costsMxn;
    expect(r.hedgedMxn).toBeCloseTo(expected, 4);
    expect(r.conserved).toBe(true);
    expect(r.surplusMxn).toBeGreaterThan(0);
  });

  test("swap hedge result does not depend on the forecast (any sT)", () => {
    const only = { ...base, legs: { swap: true, inverseEtf: false, commodity: false } };
    expect(syntheticHedge({ ...only, sT: 16 }).hedgedMxn).toBeCloseTo(syntheticHedge({ ...only, sT: 22 }).hedgedMxn, 4);
  });

  test("broken correlation leaves the commodity leg without protection", () => {
    const onlyCommodity = { ...base, legs: { swap: false, inverseEtf: false, commodity: true } };
    const holds = syntheticHedge(onlyCommodity);
    const breaks = syntheticHedge({ ...onlyCommodity, correlationRealized: 0 });
    expect(holds.hedgedMxn).toBeGreaterThan(breaks.hedgedMxn);
    expect(breaks.conserved).toBe(false);
  });

  test("inverse ETF leg suffers decay", () => {
    const etf = syntheticHedge({ ...base, legs: { swap: false, inverseEtf: true, commodity: false } });
    expect(etf.etfDragPct).toBeGreaterThan(0);
    expect(etf.hedgedMxn).toBeLessThan(etf.agreedMxn);
  });

  test("no legs means no hedge", () => {
    const r = syntheticHedge({ ...base, legs: { swap: false, inverseEtf: false, commodity: false } });
    expect(r.hedgedMxn).toBeCloseTo(r.unhedgedMxn, 6);
  });

  test("rejects invalid inputs", () => {
    expect(() => syntheticHedge({ ...base, amountUsd: 0 })).toThrow();
  });

  test("weights sum to the hedge ratio", () => {
    const w = legWeights(base.legs, 0.8);
    expect(w.swap + w.inverseEtf + w.commodity).toBeCloseTo(0.8, 10);
  });

  test("curve has requested points", () => {
    expect(synthCurve(base, 16, 21, 11)).toHaveLength(11);
  });
});

describe("Hurst and Lyapunov", () => {
  test("random-walk-like path estimates H near 0.5", () => {
    const h = estimateHurst(fbmPath(0.5, 200, 4));
    expect(h).toBeGreaterThan(0.35);
    expect(h).toBeLessThan(0.65);
  });
  test("rough path estimates low H", () => {
    const h = estimateHurst(fbmPath(0.12, 200, 4));
    expect(h).toBeLessThan(0.3);
  });
  test("rejects invalid H", () => {
    expect(() => fbmPath(1.2, 10, 1)).toThrow();
  });
  test("logistic map is stable at r=2.8 and chaotic at r=3.9", () => {
    expect(lyapunovLogistic(2.8)).toBeLessThan(0);
    expect(lyapunovLogistic(3.9)).toBeGreaterThan(0.3);
  });
});

describe("actuarialLab", () => {
  test("a full swap hedge has near-zero basis risk and no reserve need", () => {
    const lab = actuarialLab({ ...DEFAULT_SYNTHETIC, legs: { swap: true, inverseEtf: false, commodity: false } });
    expect(lab.basis.ratio).toBeLessThan(0.01);
    expect(lab.etfDragMxn).toBe(0);
  });

  test("broken correlation raises basis risk and the solvency reserve", () => {
    const ok = actuarialLab(DEFAULT_SYNTHETIC);
    const broken = actuarialLab({ ...DEFAULT_SYNTHETIC, correlationRealized: 0.2 });
    expect(broken.basis.ratio).toBeGreaterThan(ok.basis.ratio);
    expect(broken.expectedShortfallMxn).toBeGreaterThanOrEqual(ok.expectedShortfallMxn);
  });

  test("ETF drag equals weight × notional × σ²t", () => {
    const lab = actuarialLab(DEFAULT_SYNTHETIC);
    expect(lab.etfDragMxn).toBeCloseTo(0.3 * 1_000_000 * 19.6 * 0.12 ** 2 * (60 / 365), 4);
  });

  test("premium follows the equivalence principle with 20 % loading", () => {
    const lab = actuarialLab({ ...DEFAULT_SYNTHETIC, correlationRealized: 0.2 });
    expect(lab.premiumMxn).toBeCloseTo(1.2 * lab.expectedShortfallMxn, 6);
  });
});

describe("evolveOnCorrelationBreak", () => {
  test("does nothing while correlation holds", () => {
    expect(evolveOnCorrelationBreak(DEFAULT_SYNTHETIC, "v1.0", true)).toBeNull();
  });

  test("moves commodity weight to the swap and promotes when invariants pass", () => {
    const cycle = evolveOnCorrelationBreak({ ...DEFAULT_SYNTHETIC, correlationRealized: 0.3 }, "v1.0", true);
    expect(cycle?.allPass).toBe(true);
    expect(cycle?.to).toBe("v1.1");
    expect(evolvedWeights()).toEqual({ swap: 0.7, inverseEtf: 0.3, commodity: 0 });
  });

  test("rejects the mutation when backup integrity fails", () => {
    const cycle = evolveOnCorrelationBreak({ ...DEFAULT_SYNTHETIC, correlationRealized: 0.3 }, "v1.0", false);
    expect(cycle?.allPass).toBe(false);
    expect(cycle?.to).toBe("v1.0");
  });
});
