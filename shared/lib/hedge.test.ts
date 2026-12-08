import { describe, expect, test } from "vitest";
import { compareStrategies, DEFAULT_HEDGE_INPUT, payoffSeries, shieldQuote } from "./hedge";

describe("compareStrategies", () => {
  const exporter = { ...DEFAULT_HEDGE_INPUT, side: "export" as const };
  const importer = { ...DEFAULT_HEDGE_INPUT, side: "import" as const };

  test("forward fixes the same value in every scenario", () => {
    const { strategies } = compareStrategies(exporter);
    const fwd = strategies.find((s) => s.id === "forward")!;
    expect(fwd.scenarios.pesimista).toBeCloseTo(fwd.scenarios.optimista, 6);
  });

  test("exporter option floors value at strike minus premium", () => {
    const { strategies } = compareStrategies(exporter);
    const opt = strategies.find((s) => s.id === "option")!;
    const floor = exporter.amountUsd * exporter.strike - opt.protectionCost;
    expect(opt.scenarios.pesimista).toBeGreaterThanOrEqual(floor - 1e-6);
  });

  test("importer option caps cost at strike plus premium", () => {
    const { strategies } = compareStrategies(importer);
    const opt = strategies.find((s) => s.id === "option")!;
    const cap = importer.amountUsd * importer.strike + opt.protectionCost;
    expect(opt.scenarios.pesimista).toBeLessThanOrEqual(cap + 1e-6);
  });

  test("option premium rises with volatility and tenor", () => {
    const premium = (patch: Partial<typeof exporter>) =>
      compareStrategies({ ...exporter, ...patch }).strategies.find((s) => s.id === "option")!.protectionCost;
    expect(premium({ vol: 0.2 })).toBeGreaterThan(premium({ vol: 0.08 }));
    expect(premium({ days: 90 })).toBeGreaterThan(premium({ days: 30 }));
  });

  test("unhedged risk metrics are positive", () => {
    const { risk } = compareStrategies(exporter);
    expect(risk.var95).toBeGreaterThan(0);
    expect(risk.es95).toBeGreaterThanOrEqual(risk.var95);
  });

  test("custom forward points override the rate differential", () => {
    const { forward } = compareStrategies({ ...exporter, forwardPoints: 0.5 });
    expect(forward).toBeCloseTo(exporter.spot + 0.5, 10);
  });

  test("rejects invalid amount", () => {
    expect(() => compareStrategies({ ...exporter, amountUsd: 0 })).toThrow();
  });
});

describe("payoffSeries", () => {
  test("returns one point per x for each strategy", () => {
    const series = payoffSeries(DEFAULT_HEDGE_INPUT, 11);
    expect(series).toHaveLength(3);
    series.forEach((s) => expect(s.points).toHaveLength(11));
  });
});

describe("shieldQuote", () => {
  test("exporter receives agreed value minus premium", () => {
    const q = shieldQuote({ side: "export", amountUsd: 10000, agreedRate: 19, premiumPct: 0.015 });
    expect(q.agreedMxn).toBe(190000);
    expect(q.premiumMxn).toBeCloseTo(2850, 6);
    expect(q.protectedMxn).toBeCloseTo(187150, 6);
  });
  test("importer pays agreed value plus premium", () => {
    const q = shieldQuote({ side: "import", amountUsd: 1000, agreedRate: 19, premiumPct: 0.01 });
    expect(q.protectedMxn).toBeCloseTo(19190, 6);
  });
});
