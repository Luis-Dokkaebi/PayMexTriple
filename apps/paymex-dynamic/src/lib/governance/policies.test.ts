import { describe, expect, test } from "vitest";
import { checkAction, POLICY } from "./policies";

describe("governance", () => {
  test("policy object is deeply frozen", () => {
    expect(Object.isFrozen(POLICY)).toBe(true);
    expect(Object.isFrozen(POLICY.recursion)).toBe(true);
    expect(() => {
      (POLICY.recursion as { maxDepth: number }).maxDepth = 99;
    }).toThrow();
  });

  test("money actions need human approval", () => {
    expect(checkAction("pay_supplier", { killSwitch: false })).toMatchObject({ allowed: false, requiresHumanApproval: true });
    expect(checkAction("contract_hedge", { killSwitch: false, humanApproved: true }).allowed).toBe(true);
  });

  test("read-only actions are allowed", () => {
    expect(checkAction("compute", { killSwitch: false }).allowed).toBe(true);
  });

  test("agents can never modify policy", () => {
    expect(checkAction("modify_policy", { killSwitch: false, humanApproved: true }).allowed).toBe(false);
  });

  test("kill switch blocks everything", () => {
    expect(checkAction("read", { killSwitch: true }).allowed).toBe(false);
  });
});
