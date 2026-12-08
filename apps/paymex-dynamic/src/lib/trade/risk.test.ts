import { describe, expect, test } from "vitest";
import { christmasCutoff, exposureProfile, pruneSlow } from "./risk";

describe("exposureProfile", () => {
  const base = { usd: 10_000, spot: 19, vol: 0.12, rDomestic: 0.09, rForeign: 0.04 };

  test("loss at 95 % grows with the horizon", () => {
    const [d30, d60, d90] = exposureProfile({ ...base, horizons: [30, 60, 90] });
    expect(d30.loss95Mxn).toBeGreaterThan(0);
    expect(d60.loss95Mxn).toBeGreaterThan(d30.loss95Mxn);
    expect(d90.loss95Mxn).toBeGreaterThan(d60.loss95Mxn);
  });

  test("importer forward costs the forward points when MXN rate exceeds USD rate", () => {
    const [p] = exposureProfile({ ...base, horizons: [60] });
    const expected = 10_000 * 19 * (Math.exp(0.05 * (60 / 365)) - 1);
    expect(p.forwardCostMxn).toBeCloseTo(expected, 4);
  });

  test("ATM call premium is positive and below the 95 % loss", () => {
    const [p] = exposureProfile({ ...base, horizons: [60] });
    expect(p.optionCostMxn).toBeGreaterThan(0);
    expect(p.optionCostMxn).toBeLessThan(p.loss95Mxn);
  });

  test("zero exposure gives zero everywhere", () => {
    const [p] = exposureProfile({ ...base, usd: 0, horizons: [60] });
    expect(p).toMatchObject({ loss95Mxn: 0, forwardCostMxn: 0, optionCostMxn: 0 });
  });
});

describe("pruneSlow", () => {
  const order = new Date(Date.UTC(2026, 9, 15));
  const sups = [
    { id: "fast", leadDays: 10 },
    { id: "slow", leadDays: 30 },
  ];

  test("prunes suppliers that miss the cutoff with the chosen transit", () => {
    const res = pruneSlow(sups, order, 38, christmasCutoff(order));
    expect(res.find((r) => r.id === "fast")?.pruned).toBe(false);
    expect(res.find((r) => r.id === "slow")?.pruned).toBe(true);
  });

  test("cutoff is December 15 of the order year", () => {
    expect(christmasCutoff(order).toISOString().slice(0, 10)).toBe("2026-12-15");
  });

  test("arrival equals order date plus lead and transit days", () => {
    const [r] = pruneSlow([{ id: "x", leadDays: 5 }], order, 5, christmasCutoff(order));
    expect(r.arrival.toISOString().slice(0, 10)).toBe("2026-10-25");
  });
});
