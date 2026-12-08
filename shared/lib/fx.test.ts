import { describe, expect, test } from "vitest";
import {
  forwardRate,
  garmanKohlhagen,
  lossStats,
  markovStep,
  mulberry32,
  normCdf,
  percentile,
  simulateFan,
  simulateTerminalRates,
  stationaryDistribution,
} from "./fx";

describe("normCdf", () => {
  test("matches known values", () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 6);
    expect(normCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normCdf(-1.96)).toBeCloseTo(0.025, 3);
  });
});

describe("garmanKohlhagen", () => {
  const base = { spot: 19, strike: 19, years: 60 / 365, vol: 0.12, rDomestic: 0.09, rForeign: 0.04 };

  test("satisfies put-call parity", () => {
    const call = garmanKohlhagen({ ...base, type: "call" });
    const put = garmanKohlhagen({ ...base, type: "put" });
    const parity =
      base.spot * Math.exp(-base.rForeign * base.years) - base.strike * Math.exp(-base.rDomestic * base.years);
    expect(call - put).toBeCloseTo(parity, 8);
  });

  test("premium grows with volatility and tenor", () => {
    const low = garmanKohlhagen({ ...base, type: "put", vol: 0.08 });
    const high = garmanKohlhagen({ ...base, type: "put", vol: 0.2 });
    const short = garmanKohlhagen({ ...base, type: "put", years: 30 / 365 });
    const long = garmanKohlhagen({ ...base, type: "put", years: 90 / 365 });
    expect(high).toBeGreaterThan(low);
    expect(long).toBeGreaterThan(short);
  });

  test("returns intrinsic value at expiry", () => {
    expect(garmanKohlhagen({ ...base, years: 0, strike: 20, type: "put" })).toBeCloseTo(1, 10);
    expect(garmanKohlhagen({ ...base, years: 0, strike: 20, type: "call" })).toBe(0);
  });

  test("rejects invalid inputs", () => {
    expect(() => garmanKohlhagen({ ...base, spot: -1, type: "put" })).toThrow();
    expect(() => garmanKohlhagen({ ...base, vol: 0, type: "put" })).toThrow();
  });
});

describe("forwardRate", () => {
  test("uses interest-rate differential", () => {
    expect(forwardRate(19, 0.09, 0.04, 1)).toBeCloseTo(19 * Math.exp(0.05), 10);
    expect(forwardRate(19, 0.09, 0.04, 0)).toBe(19);
  });
});

describe("percentile", () => {
  test("interpolates linearly", () => {
    const xs = [1, 2, 3, 4, 5];
    expect(percentile(xs, 0)).toBe(1);
    expect(percentile(xs, 0.5)).toBe(3);
    expect(percentile(xs, 1)).toBe(5);
    expect(percentile(xs, 0.25)).toBe(2);
  });
  test("throws on empty input", () => {
    expect(() => percentile([], 0.5)).toThrow();
  });
});

describe("Monte Carlo", () => {
  test("is deterministic for a seed and sorted", () => {
    const a = simulateTerminalRates({ spot: 19, vol: 0.12, days: 60, paths: 500, seed: 7 });
    const b = simulateTerminalRates({ spot: 19, vol: 0.12, days: 60, paths: 500, seed: 7 });
    expect(a).toEqual(b);
    expect([...a].sort((x, y) => x - y)).toEqual(a);
  });

  test("median stays near spot without drift", () => {
    const xs = simulateTerminalRates({ spot: 19, vol: 0.12, days: 60, paths: 4000, seed: 3 });
    expect(percentile(xs, 0.5)).toBeGreaterThan(18.6);
    expect(percentile(xs, 0.5)).toBeLessThan(19.4);
  });

  test("fan widens with time", () => {
    const fan = simulateFan({ spot: 19, vol: 0.12, days: 90, steps: 3, paths: 1000, seed: 1 });
    expect(fan).toHaveLength(4);
    expect(fan[0]).toEqual({ day: 0, p5: 19, p50: 19, p95: 19 });
    const width = (i: number) => fan[i].p95 - fan[i].p5;
    expect(width(3)).toBeGreaterThan(width(1));
  });

  test("rng yields values in [0,1)", () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 100; i += 1) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("lossStats", () => {
  test("exporter loses when received value falls", () => {
    const values = Array.from({ length: 100 }, (_, i) => 100 - i); // 100..1
    const { var95, es95 } = lossStats(values, 100, "export");
    expect(var95).toBeGreaterThan(90);
    expect(es95).toBeGreaterThanOrEqual(var95);
  });
  test("importer loses when cost rises", () => {
    const values = Array.from({ length: 100 }, (_, i) => 100 + i);
    const { var95 } = lossStats(values, 100, "import");
    expect(var95).toBeGreaterThan(90);
  });
  test("never negative", () => {
    const { var95, es95 } = lossStats([200, 210], 100, "export");
    expect(var95).toBe(0);
    expect(es95).toBe(0);
  });
});

describe("Markov", () => {
  const m = [
    [0.9, 0.08, 0.02],
    [0.3, 0.6, 0.1],
    [0.2, 0.4, 0.4],
  ];
  test("step preserves probability mass", () => {
    const next = markovStep([1, 0, 0], m);
    expect(next.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(next).toEqual([0.9, 0.08, 0.02]);
  });
  test("stationary distribution is a fixed point", () => {
    const pi = stationaryDistribution(m);
    const next = markovStep(pi, m);
    pi.forEach((p, i) => expect(next[i]).toBeCloseTo(p, 6));
  });
});
