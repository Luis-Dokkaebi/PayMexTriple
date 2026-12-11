import { describe, expect, test } from "vitest";
import { DEMO_FLOWS, DEMO_MARKET } from "./case";
import { analyzeOperation, cipForward, crossRate, crossVol, DEMO_INPUT, fanBands, netExposure, simulateJoint, tailStats, triangularCheck } from "./engine";

describe("cross rates", () => {
  test("CNY/MXN is USD/MXN divided by USD/CNY", () => {
    expect(crossRate(19, 7.2)).toBeCloseTo(2.6389, 4);
  });

  test("triangular check flags an inconsistent quote", () => {
    expect(triangularCheck({ usdMxn: 19, usdCny: 7.2, cnyMxn: 19 / 7.2 }).consistent).toBe(true);
    const bad = triangularCheck({ usdMxn: 19, usdCny: 7.2, cnyMxn: 2.7 });
    expect(bad.consistent).toBe(false);
    expect(bad.deviationBps).toBeGreaterThan(200);
  });

  test("cross volatility follows σ² = σ₁² + σ₂² − 2ρσ₁σ₂", () => {
    expect(crossVol(0.12, 0.04, 0.25)).toBeCloseTo(Math.sqrt(0.0136), 10);
    expect(() => crossVol(0.1, 0.1, 2)).toThrow();
  });

  test("simulated CNY/MXN volatility matches the analytical cross volatility", () => {
    const j = simulateJoint(DEMO_MARKET, 365, 20000, 3);
    const logs = j.cnyMxn.map((x) => Math.log(x));
    const mean = logs.reduce((a, b) => a + b, 0) / logs.length;
    const sd = Math.sqrt(logs.reduce((a, b) => a + (b - mean) ** 2, 0) / logs.length);
    expect(sd).toBeCloseTo(crossVol(0.12, 0.04, 0.25), 2);
  });
});

describe("forward by covered interest parity", () => {
  test("worked example: CNY/MXN 60 days, MXN 9 % vs CNY 2 % ACT/360", () => {
    const s = 19 / 7.2;
    expect(cipForward(s, 0.09, 0.02, 60)).toBeCloseTo((s * 1.015) / (1 + 0.02 / 6), 10);
    expect(cipForward(s, 0.09, 0.02, 60)).toBeGreaterThan(s);
  });
});

describe("netExposure", () => {
  test("nets contractual and probable flows by currency and bucket", () => {
    const b = netExposure(DEMO_FLOWS);
    const cny60 = b.find((x) => x.currency === "CNY" && x.bucket === 60);
    expect(cny60).toMatchObject({ pagos: 1_800_000, cobros: 300_000, net: -1_500_000, netContractual: -1_800_000 });
    expect(b.find((x) => x.currency === "USD" && x.bucket === 30)?.net).toBe(-40_000);
  });
});

describe("tail stats", () => {
  test("ES is at least VaR", () => {
    const losses = Array.from({ length: 1000 }, (_, i) => i - 500);
    const t = tailStats(losses);
    expect(t.es95).toBeGreaterThanOrEqual(t.var95);
  });
});

describe("analyzeOperation (demo case)", () => {
  const a = analyzeOperation();

  test("exposure is 1.8 M CNY at the reference rate", () => {
    expect(a.exposureMxn).toBeCloseTo(1_800_000 * (19 / 7.2), 0);
  });

  test("importer: adverse scenario costs more than central and favorable", () => {
    expect(a.scenarios.adverse.valueMxn).toBeGreaterThan(a.scenarios.central.valueMxn);
    expect(a.scenarios.central.valueMxn).toBeGreaterThan(a.scenarios.favorable.valueMxn);
    expect(a.scenarios.adverse.vsReferenceMxn).toBeLessThan(0);
  });

  test("forward removes FX variance; option caps the adverse cost; future leaves basis", () => {
    const by = Object.fromEntries(a.strategies.map((s) => [s.id, s]));
    expect(by.forward.residualRatio).toBe(0);
    expect(by.option.outcomes!.adverse).toBeLessThan(by.none.outcomes!.adverse);
    expect(by.future.residualRatio!).toBeGreaterThan(0);
    expect(by.future.residualRatio!).toBeLessThan(1);
    expect(by.natural.residualRatio!).toBeLessThan(1);
    expect(by.swap.available).toBe(false);
  });

  test("no strategy names a verified counterparty", () => {
    expect(a.strategies.every((s) => !/banco|bank|s\.a\./i.test(s.provider))).toBe(true);
  });

  test("manual stress uses ±shift around the reference", () => {
    const s = analyzeOperation({ ...DEMO_INPUT, shiftPct: 0.1 });
    expect(s.scenarioKind).toBe("estrés manual");
    expect(s.scenarios.adverse.rate).toBeCloseTo(a.reference * 1.1, 10);
  });

  test("exporter: favorable is the high rate", () => {
    const e = analyzeOperation({ ...DEMO_INPUT, side: "export", currency: "USD", amount: 250_000, offsetAmount: 0 });
    expect(e.scenarios.favorable.rate).toBeGreaterThan(e.scenarios.adverse.rate);
    expect(e.strategies.find((s) => s.id === "natural")?.available).toBe(false);
  });

  test("rejects invalid inputs", () => {
    expect(() => analyzeOperation({ ...DEMO_INPUT, amount: 0 })).toThrow();
    expect(() => analyzeOperation({ ...DEMO_INPUT, dueDays: 0 })).toThrow();
    expect(() => analyzeOperation({ ...DEMO_INPUT, shiftPct: 1.5 })).toThrow();
  });

  test("is deterministic for a seed", () => {
    expect(analyzeOperation().tail.es95).toBe(a.tail.es95);
  });
});

describe("fanBands", () => {
  test("bands widen with the horizon and stay ordered", () => {
    const [p30, p90] = fanBands(2.64, 0.117, 0.07, [30, 90]);
    expect(p90.p95 - p90.p5).toBeGreaterThan(p30.p95 - p30.p5);
    expect(p30.p5).toBeLessThan(p30.p25);
    expect(p30.p75).toBeLessThan(p30.p95);
  });
});
