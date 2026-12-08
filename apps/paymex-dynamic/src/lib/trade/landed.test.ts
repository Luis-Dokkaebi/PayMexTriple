import { describe, expect, test } from "vitest";
import { BROKER_FEE_MXN, christmasCheck, grossMargin, landedCost, type FreightMode } from "./landed";

const SEA: FreightMode = { id: "maritimo", label: "Marítimo", usdPerKg: 1, transitDays: 35, risk: "" };

describe("landedCost", () => {
  test("adds goods, freight, insurance, tariff, DTA and broker", () => {
    const c = landedCost({ unitUsd: 10, qty: 100, kgPerUnit: 1, freight: SEA, tariffPct: 0.2, fxRate: 19 });
    expect(c.goodsUsd).toBe(1000);
    expect(c.freightUsd).toBe(100);
    expect(c.customsValueMxn).toBeCloseTo((1000 + 100 + 4) * 19, 6);
    expect(c.totalMxn).toBeCloseTo(c.customsValueMxn * 1.208 + BROKER_FEE_MXN, 6);
    expect(c.perUnitMxn).toBeCloseTo(c.totalMxn / 100, 6);
  });
  test("domestic supplier skips tariff, DTA, broker and import VAT", () => {
    const c = landedCost({ unitUsd: 10, qty: 100, kgPerUnit: 1, freight: SEA, tariffPct: 0.2, fxRate: 19, domestic: true });
    expect(c.tariffMxn).toBe(0);
    expect(c.brokerMxn).toBe(0);
    expect(c.ivaMxn).toBe(0);
    expect(c.totalMxn).toBeCloseTo(c.customsValueMxn, 6);
  });
  test("rejects zero quantity", () => {
    expect(() => landedCost({ unitUsd: 10, qty: 0, kgPerUnit: 1, freight: SEA, tariffPct: 0, fxRate: 19 })).toThrow();
  });
});

describe("grossMargin", () => {
  test("uses net-of-IVA price", () => {
    expect(grossMargin(1160, 500)).toBeCloseTo(0.5, 10);
  });
});

describe("christmasCheck", () => {
  test("early order arrives on time", () => {
    const r = christmasCheck(new Date("2026-08-01T00:00:00Z"), 30, 35);
    expect(r.onTime).toBe(true);
    expect(r.targetYear).toBe(2026);
  });
  test("late order targets next year", () => {
    const r = christmasCheck(new Date("2026-12-08T00:00:00Z"), 30, 35);
    expect(r.onTime).toBe(false);
    expect(r.targetYear).toBe(2027);
    expect(r.orderBy.getUTCFullYear()).toBe(2027);
  });
});
