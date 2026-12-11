import { describe, expect, test } from "vitest";
import { adjustmentCoefficient, basisRisk, equivalencePremium, lundbergBound, reserveForRuin, ruinProbabilityExp, volatilityDrag } from "./actuarial";

describe("actuarial", () => {
  test("equivalence premium adds the safety loading to the expected loss", () => {
    expect(equivalencePremium(1000, 0.2)).toBeCloseTo(1200, 10);
  });

  test("adjustment coefficient for exponential claims is θ/((1+θ)μ)", () => {
    expect(adjustmentCoefficient(0.25, 100)).toBeCloseTo(0.25 / (1.25 * 100), 12);
  });

  test("exact exponential ruin probability stays under the Lundberg bound", () => {
    const R = adjustmentCoefficient(0.2, 50);
    for (const u of [0, 100, 500, 2000]) {
      expect(ruinProbabilityExp(u, 0.2, 50)).toBeLessThanOrEqual(lundbergBound(u, R) + 1e-12);
    }
  });

  test("reserve for a target ruin bound inverts the Lundberg bound", () => {
    const R = adjustmentCoefficient(0.3, 1000);
    const u = reserveForRuin(0.01, R);
    expect(lundbergBound(u, R)).toBeCloseTo(0.01, 10);
  });

  test("rejects a non-positive safety loading", () => {
    expect(() => adjustmentCoefficient(0, 10)).toThrow();
  });

  test("volatility drag: inverse ETF loses σ²t, 1x loses nothing", () => {
    expect(volatilityDrag(-1, 0.2, 1)).toBeCloseTo(-0.04, 12);
    expect(volatilityDrag(1, 0.2, 1)).toBe(-0);
    expect(volatilityDrag(2, 0.2, 0.5)).toBeCloseTo(-0.02, 12);
  });

  test("basis risk is zero for a perfect hedge and one with no hedge", () => {
    const exposure = [-3, -1, 0, 2, 5];
    expect(basisRisk(exposure, exposure.map((x) => -x)).ratio).toBeCloseTo(0, 12);
    const none = basisRisk(exposure, exposure.map(() => 0));
    expect(none.ratio).toBeCloseTo(1, 12);
    expect(none.effectiveness).toBeCloseTo(0, 12);
  });
});
