import { describe, expect, test } from "vitest";
import { bumpVersion, shiftWeight, verifyInvariants } from "./evolution";

describe("verifyInvariants", () => {
  test("passes only when every invariant holds", () => {
    const ok = verifyInvariants([
      { id: "m", label: "Margen", value: 0.1, limit: 0, op: ">=" },
      { id: "c", label: "CVA", value: 0.5, limit: 1, op: "<=" },
    ]);
    expect(ok.allPass).toBe(true);
    const bad = verifyInvariants([{ id: "c", label: "CVA", value: 2, limit: 1, op: "<=" }]);
    expect(bad.allPass).toBe(false);
    expect(bad.results[0].pass).toBe(false);
  });
});

describe("bumpVersion", () => {
  test("promotes a minor version only when verification passes", () => {
    expect(bumpVersion("v1.0", true)).toBe("v1.1");
    expect(bumpVersion("v1.9", true)).toBe("v1.10");
    expect(bumpVersion("v1.1", false)).toBe("v1.1");
  });
});

describe("shiftWeight", () => {
  test("moves weight between edges, keeps the total and does not mutate", () => {
    const w = { a: 0.5, b: 0.3, c: 0.2 };
    const out = shiftWeight(w, "c", "a", 0.15);
    expect(out).toEqual({ a: 0.65, b: 0.3, c: 0.05 });
    expect(w.c).toBe(0.2);
    expect(Object.values(out).reduce((x, y) => x + y, 0)).toBeCloseTo(1, 12);
  });

  test("never moves more weight than the source holds", () => {
    expect(shiftWeight({ a: 0.1, b: 0.9 }, "a", "b", 0.5)).toEqual({ a: 0, b: 1 });
  });
});
