import { describe, expect, test } from "vitest";
import { backtestAt, CREDIT_LINE, macroCycle, MODEL_VOL } from "./treasuryEvolution";

describe("macroCycle", () => {
  const cycle = macroCycle("v1.0");

  test("the stale model fails out-of-sample backtesting", () => {
    expect(cycle.backtestBefore.kupiec.reject).toBe(true);
    expect(cycle.backtestBefore.z2Reject).toBe(true);
  });

  test("the recalibrated model passes Kupiec", () => {
    expect(cycle.backtestAfter.kupiec.reject).toBe(false);
  });

  test("all invariants pass and the policy is promoted", () => {
    expect(cycle.invariants.map((i) => [i.id, i.pass])).toEqual([
      ["kupiec", true],
      ["cvar", true],
      ["cva", true],
      ["line", true],
    ]);
    expect(cycle.to).toBe("v1.1");
  });

  test("the mix respects the forward credit line and at least one counterparty is blocked", () => {
    expect(cycle.mixAfter.weights.forward).toBeLessThanOrEqual(CREDIT_LINE);
    expect(cycle.quotes.some((q) => q.blocked)).toBe(true);
  });

  test("a calibrated model passes in calm markets", () => {
    expect(backtestAt(MODEL_VOL, MODEL_VOL).kupiec.reject).toBe(false);
  });
});
