import { describe, expect, test } from "vitest";
import { cvar, DEFAULT_LAB_INPUT, labAnalysis, optimizeMix, zeroCostCollar, histogram, settleAt } from "./hedgeLab";

const exp = DEFAULT_LAB_INPUT;
const imp = { ...DEFAULT_LAB_INPUT, side: "import" as const };

describe("cvar", () => {
  test("averages the tail beyond VaR", () => {
    const losses = Array.from({ length: 100 }, (_, i) => i + 1);
    const r = cvar(losses, 0.95);
    expect(r.var).toBeCloseTo(95.05, 2);
    expect(r.es).toBeCloseTo(98, 0);
  });
  test("throws on empty input", () => {
    expect(() => cvar([], 0.95)).toThrow();
  });
});

describe("zeroCostCollar", () => {
  test("exporter: call premium equals put premium", () => {
    const c = zeroCostCollar(exp, 18.7);
    expect(c.putStrike).toBe(18.7);
    expect(c.callStrike).toBeGreaterThan(18.7);
    const a = labAnalysis({ ...exp, putStrike: c.putStrike, callStrike: c.callStrike });
    expect(Math.abs(a.premiums.collar)).toBeLessThan(1e-4);
  });
  test("importer: solves the put strike under the cap", () => {
    const c = zeroCostCollar(imp, 19.6);
    expect(c.callStrike).toBe(19.6);
    expect(c.putStrike).toBeLessThan(19.6);
  });
});

describe("labAnalysis", () => {
  const a = labAnalysis(exp);
  const get = (id: string) => a.strategies.find((s) => s.id === id)!;

  test("returns the five strategies", () => {
    expect(a.strategies.map((s) => s.id)).toEqual(["none", "forward", "option", "collar", "factoring"]);
  });

  test("hedges cut tail risk versus no hedge", () => {
    expect(get("forward").es95).toBeLessThan(get("none").es95);
    expect(get("option").es95).toBeLessThan(get("none").es95);
    expect(get("collar").es95).toBeLessThan(get("none").es95);
  });

  test("forward loss is a constant (prediction-error invariance)", () => {
    const f = get("forward");
    expect(Math.max(...f.values) - Math.min(...f.values)).toBeLessThan(1e-6);
  });

  test("exporter option floor holds in every path (Teorema B.1)", () => {
    const floor = exp.amountUsd * (exp.strike - a.premiums.option);
    expect(Math.min(...get("option").values)).toBeGreaterThanOrEqual(floor - 1e-6);
  });

  test("collar outcome stays inside the band", () => {
    const vals = get("collar").values;
    const prem = a.premiums.collar * exp.amountUsd;
    expect(Math.min(...vals)).toBeGreaterThanOrEqual(exp.amountUsd * exp.putStrike - prem - 1e-6);
    expect(Math.max(...vals)).toBeLessThanOrEqual(exp.amountUsd * exp.callStrike - prem + 1e-6);
  });

  test("factoring is not applicable for importers", () => {
    const i = labAnalysis(imp);
    expect(i.strategies.find((s) => s.id === "factoring")!.applicable).toBe(false);
  });
});

describe("optimizeMix", () => {
  test("respects the forward credit-line cap and fills with collar", () => {
    const c = zeroCostCollar(exp, 18.7);
    const mix = optimizeMix({ ...exp, putStrike: c.putStrike, callStrike: c.callStrike }, { maxForward: 0.6, premiumBudgetMxn: 0 });
    expect(mix.weights.forward).toBeCloseTo(0.6, 6);
    expect(mix.weights.forward + mix.weights.collar + mix.weights.option).toBeCloseTo(1, 6);
    expect(mix.costMxn).toBeLessThanOrEqual(1e-6);
  });
  test("full forward when unconstrained", () => {
    const mix = optimizeMix(exp, { maxForward: 1, premiumBudgetMxn: 0 });
    expect(mix.weights.forward).toBeCloseTo(1, 6);
    expect(mix.es95).toBeLessThan(1e-6);
  });
});

describe("histogram", () => {
  test("counts every value once", () => {
    const h = histogram([1, 2, 3, 4, 5], 1, 5, 4);
    expect(h.reduce((a, b) => a + b.count, 0)).toBe(5);
  });
});

describe("settleAt", () => {
  test("forward pays the same at 17 and at 21", () => {
    expect(settleAt(exp, "forward", 17)).toBeCloseTo(settleAt(exp, "forward", 21), 6);
    expect(settleAt(exp, "none", 17)).toBe(exp.amountUsd * 17);
  });
});
