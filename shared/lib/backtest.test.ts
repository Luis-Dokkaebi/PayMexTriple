import { describe, expect, test } from "vitest";
import { acerbiSzekelyZ2, backtestVar, kupiecPof } from "./backtest";

describe("kupiecPof", () => {
  test("does not reject when exceptions match the expected rate", () => {
    const r = kupiecPof(250, 12, 0.05);
    expect(r.reject).toBe(false);
    expect(r.expected).toBeCloseTo(12.5, 10);
  });

  test("rejects when exceptions are far above the expected rate", () => {
    expect(kupiecPof(250, 30, 0.05).reject).toBe(true);
  });

  test("handles zero exceptions without NaN", () => {
    const r = kupiecPof(250, 0, 0.05);
    expect(Number.isFinite(r.lr)).toBe(true);
    expect(r.reject).toBe(true);
  });
});

describe("acerbiSzekelyZ2", () => {
  test("is about −1 when no loss reaches VaR and positive when tail losses exceed ES", () => {
    expect(acerbiSzekelyZ2([1, 1, 1], [5, 5, 5], [6, 6, 6], 0.05)).toBeCloseTo(-1, 10);
    const z = acerbiSzekelyZ2([20, 0, 0, 0], [5, 5, 5, 5], [6, 6, 6, 6], 0.05);
    expect(z).toBeGreaterThan(0.7);
  });
});

describe("backtestVar", () => {
  test("a well calibrated model passes both tests", () => {
    const r = backtestVar({ modelVol: 0.12, realizedVol: 0.12, days: 500, notional: 1_000_000, seed: 7 });
    expect(r.kupiec.reject).toBe(false);
    expect(r.z2Reject).toBe(false);
  });

  test("an under-estimated volatility fails both tests", () => {
    const r = backtestVar({ modelVol: 0.12, realizedVol: 0.24, days: 500, notional: 1_000_000, seed: 7 });
    expect(r.kupiec.reject).toBe(true);
    expect(r.z2Reject).toBe(true);
  });
});
