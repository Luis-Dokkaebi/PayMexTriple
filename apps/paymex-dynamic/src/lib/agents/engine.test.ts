import { describe, expect, test } from "vitest";
import { buildIntentTree, runOrchestrator, type AgentSpec } from "./engine";

describe("runOrchestrator", () => {
  test("spawns every node of the intent tree and closes each one", () => {
    const res = runOrchestrator(buildIntentTree("botas para mujer"));
    const spawns = res.events.filter((e) => e.type === "spawn");
    const dones = res.events.filter((e) => e.type === "done");
    expect(res.halted).toBe(false);
    expect(spawns.length).toBe(res.nodes);
    expect(dones.length).toBe(res.nodes);
    expect(res.maxDepthReached).toBe(3);
  });

  test("children spawn after their parent", () => {
    const res = runOrchestrator(buildIntentTree("lámparas"));
    const order = res.events.filter((e) => e.type === "spawn").map((e) => e.id);
    expect(order.indexOf("A")).toBeLessThan(order.indexOf("A1"));
    expect(order.indexOf("A1")).toBeLessThan(order.indexOf("A1a"));
  });

  test("halts when depth budget is exceeded", () => {
    const res = runOrchestrator(buildIntentTree("x"), { maxDepth: 1, maxNodes: 100, maxCostUsd: 10 });
    expect(res.halted).toBe(true);
    expect(res.events.at(-1)).toMatchObject({ type: "budget_exceeded" });
  });

  test("halts when node budget is exceeded", () => {
    const res = runOrchestrator(buildIntentTree("x"), { maxDepth: 10, maxNodes: 3, maxCostUsd: 10 });
    expect(res.nodes).toBe(3);
    expect(res.halted).toBe(true);
  });

  test("halts when cost budget is exceeded", () => {
    const pricey: AgentSpec = { id: "r", label: "r", kind: "orchestrator", children: [{ id: "c", label: "c", kind: "task", cost: 5 }] };
    const res = runOrchestrator(pricey, { maxDepth: 5, maxNodes: 5, maxCostUsd: 1 });
    expect(res.halted).toBe(true);
    expect(res.nodes).toBe(1);
  });
});
