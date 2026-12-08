import { describe, expect, test } from "vitest";
import { checkQuotes, COUNTERPARTIES, cva, expectedExposure, MACRO_ALERT_EVIDENCE, updatePd } from "./counterparty";

describe("counterparty", () => {
  test("posterior adds stress events to alpha", () => {
    const p = updatePd(1, 99, { stress: 3, observations: 10 });
    expect(p.alpha).toBe(4);
    expect(p.beta).toBe(106);
    expect(p.mean).toBeCloseTo(4 / 110, 12);
  });
  test("rejects impossible evidence", () => {
    expect(() => updatePd(1, 1, { stress: 5, observations: 2 })).toThrow();
  });
  test("CVA grows with PD and exposure", () => {
    const epe = expectedExposure(1_000_000, 0.12, 0.25);
    expect(epe).toBeCloseTo(0.4 * 0.12 * 0.5 * 1_000_000, 6);
    expect(cva(epe, 0.02, 0.6, 0.25)).toBeGreaterThan(cva(epe, 0.01, 0.6, 0.25));
  });
  test("no quote blocked in calm conditions", () => {
    const r = checkQuotes(4_750_000, 0.12, 60 / 365, 1, {});
    expect(r.every((q) => !q.blocked)).toBe(true);
    expect(r).toHaveLength(COUNTERPARTIES.length);
  });
  test("macro alert blocks the counterparty whose CVA crosses the threshold", () => {
    const r = checkQuotes(4_750_000, 0.2, 60 / 365, 1, MACRO_ALERT_EVIDENCE);
    expect(r.find((q) => q.counterparty.id === "t3")!.blocked).toBe(true);
    expect(r.find((q) => q.counterparty.id === "t1")!.blocked).toBe(false);
  });
});
