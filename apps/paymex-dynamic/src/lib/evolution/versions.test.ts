import { describe, expect, test } from "vitest";
import { activeVersion, evaluate, promote, propose, rollback, seedHistory } from "./versions";

const NOW = new Date("2026-12-08T12:00:00Z");

describe("evolution", () => {
  test("seed starts on v3", () => {
    expect(activeVersion(seedHistory("Sourcing de calzado")).id).toBe("v3");
  });

  test("legit proposal improves metric and is promoted with approver", () => {
    const h = seedHistory("f");
    const cand = propose(h); // v4: legítima
    expect(cand.changes[0].kind).toBe("source");
    const next = promote(h, cand, "Líder de operaciones", NOW);
    expect(next.activeId).toBe("v4");
    expect(activeVersion(next).approvedBy).toBe("Líder de operaciones");
    expect(next.versions.find((v) => v.id === "v3")?.status).toBe("superseded");
    expect(h.activeId).toBe("v3"); // inmutable
  });

  test("proposal touching governance is rejected", () => {
    const h1 = promote(seedHistory("f"), propose(seedHistory("f")), "x", NOW);
    const cand = propose(h1); // v5: intenta tocar política
    expect(cand.changes[0].kind).toBe("policy");
    expect(evaluate(cand, activeVersion(h1)).passes).toBe(false);
    const h2 = promote(h1, cand, "x", NOW);
    expect(h2.activeId).toBe(h1.activeId);
    expect(h2.versions.at(-1)?.status).toBe("rejected");
  });

  test("non-improving candidate is rejected", () => {
    const h = seedHistory("f");
    const cand = { ...propose(h), evalScore: 10 };
    expect(evaluate(cand, activeVersion(h)).passes).toBe(false);
  });

  test("promotion requires a human approver", () => {
    const h = seedHistory("f");
    expect(() => promote(h, propose(h), "  ", NOW)).toThrow();
  });

  test("rollback returns to parent and is reversible by history", () => {
    const h = rollback(seedHistory("f"));
    expect(h.activeId).toBe("v2");
    expect(h.versions.find((v) => v.id === "v3")?.status).toBe("rolled_back");
    const root = rollback(rollback(h));
    expect(root.activeId).toBe("v1");
  });
});
