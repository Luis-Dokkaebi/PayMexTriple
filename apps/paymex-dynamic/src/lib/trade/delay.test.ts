import { describe, expect, test } from "vitest";
import { CALM_PORT, CONGESTED_PORT, exposureWithDelay, MAX_MISS_PROB, missProbability, portDelayCycle } from "./delay";

const BASE = { usd: 20_000, spot: 19, vol: 0.12, rDomestic: 0.09, rForeign: 0.04, baseDays: 60, slackDays: 30 };

describe("missProbability", () => {
  test("is p·e^(−slack/mean) with positive slack", () => {
    expect(missProbability(CONGESTED_PORT, 14)).toBeCloseTo(0.45 * Math.exp(-1), 10);
  });

  test("is certain when the shipment is already late", () => {
    expect(missProbability(CALM_PORT, -1)).toBe(1);
  });
});

describe("exposureWithDelay", () => {
  test("a stochastic delay lengthens the horizon and the tail loss", () => {
    const calm = exposureWithDelay({ ...BASE, regime: { prob: 0, meanDays: 1 } });
    const congested = exposureWithDelay({ ...BASE, regime: CONGESTED_PORT });
    expect(calm.expectedDays).toBe(60);
    expect(congested.expectedDays).toBeGreaterThan(60);
    expect(congested.p95Days).toBeGreaterThan(60);
    expect(congested.loss95DelayMxn).toBeGreaterThan(congested.loss95BaseMxn);
  });

  test("hedging up to τ₉₅ shrinks the residual uncovered tail", () => {
    const short = exposureWithDelay({ ...BASE, regime: CONGESTED_PORT });
    const long = exposureWithDelay({ ...BASE, regime: CONGESTED_PORT, hedgeDays: Math.ceil(short.p95Days) });
    expect(long.residualEs95Mxn).toBeLessThan(short.residualEs95Mxn);
  });

  test("a peso payment has no FX exposure", () => {
    const r = exposureWithDelay({ ...BASE, usd: 0, regime: CONGESTED_PORT });
    expect(r.loss95DelayMxn).toBe(0);
    expect(r.residualEs95Mxn).toBe(0);
  });

  test("rejects invalid regimes", () => {
    expect(() => exposureWithDelay({ ...BASE, regime: { prob: 2, meanDays: 5 } })).toThrow();
  });
});

describe("portDelayCycle", () => {
  const input = { ...BASE, version: "v1.0", netPrice: 1000, qty: 500, netMargin: 0.4 };

  test("promotes v1.1 when there is slack and margin", () => {
    const c = portDelayCycle(input);
    expect(c.hedgeDays).toBeGreaterThan(60);
    expect(c.netMarginAfter).toBeLessThan(0.4);
    expect(c.invariants.every((i) => i.pass)).toBe(true);
    expect(c.to).toBe("v1.1");
  });

  test("rejects the mutation when Christmas is at risk", () => {
    const c = portDelayCycle({ ...input, slackDays: 2 });
    expect(c.after.missProb).toBeGreaterThan(MAX_MISS_PROB);
    expect(c.allPass).toBe(false);
    expect(c.to).toBe("v1.0");
  });
});
