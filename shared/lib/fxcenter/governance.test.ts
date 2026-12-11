import { describe, expect, test } from "vitest";
import { AGENTS, executionLayers, runAgents } from "./agents";
import { checkLimits, DEMO_PEOPLE, INITIAL_APPROVAL, step, type ApprovalState } from "./approval";
import { analyzeOperation, DEMO_INPUT } from "./engine";
import { compareIncentives, DEMO_INCENTIVE, RECOMMENDED_INCENTIVE } from "./incentive";
import { indicativePremium } from "./premium";
import { buildClientSummary, buildCommitteeReport } from "./report";

const person = (role: string) => DEMO_PEOPLE.find((p) => p.role === role)!;

describe("agents", () => {
  test("27 agents AG-00..AG-26 across six groups", () => {
    expect(AGENTS.map((x) => x.id)).toEqual(Array.from({ length: 27 }, (_, i) => `AG-${String(i).padStart(2, "0")}`));
    expect(new Set(AGENTS.map((x) => x.group)).size).toBe(6);
  });

  test("no agent can execute, approve or move funds", () => {
    expect(AGENTS.every((x) => !x.permissions.executeTrades && !x.permissions.approve && !x.permissions.moveFunds)).toBe(true);
  });

  test("dependencies exist and form a DAG rooted at AG-00", () => {
    const ids = new Set(AGENTS.map((x) => x.id));
    expect(AGENTS.every((x) => x.deps.every((d) => ids.has(d)))).toBe(true);
    const layers = executionLayers();
    expect(layers[0]).toEqual(["AG-00"]);
    expect(layers.flat()).toHaveLength(27);
  });

  test("a run reports every agent, honestly flags missing data and never claims a verified quote", () => {
    const a = analyzeOperation();
    const runs = runAgents(a, indicativePremium({ ...DEMO_INPUT }));
    expect(runs).toHaveLength(27);
    expect(runs.find((r) => r.id === "AG-18")?.status).toBe("advertencia");
    expect(runs.find((r) => r.id === "AG-10")?.status).toBe("validado");
  });
});

describe("approval workflow", () => {
  function run(actions: [Parameters<typeof step>[1], string][]): ApprovalState {
    return actions.reduce((s, [action, role]) => step(s, action, person(role)).state, INITIAL_APPROVAL);
  }

  test("requires two distinct approvers and the preparer cannot approve", () => {
    const prepared = run([[{ type: "analizar" }, "analista"], [{ type: "enviar_a_aprobacion" }, "analista"]]);
    expect(prepared.status).toBe("propuesta_preparada");
    expect(step(prepared, { type: "aprobar" }, person("analista")).ok).toBe(false);
    const once = step(prepared, { type: "aprobar" }, person("tesoreria")).state;
    expect(step(once, { type: "aprobar" }, person("tesoreria")).ok).toBe(false);
    const twice = step(once, { type: "aprobar" }, person("cfo")).state;
    expect(twice.approvals.map((x) => x.role)).toEqual(["tesoreria", "cfo"]);
  });

  test("without an integration nothing is sent to a counterparty, even fully approved", () => {
    const s = run([
      [{ type: "analizar" }, "analista"],
      [{ type: "enviar_a_aprobacion" }, "analista"],
      [{ type: "aprobar" }, "tesoreria"],
      [{ type: "aprobar" }, "cfo"],
      [{ type: "revision_legal" }, "legal"],
    ]);
    const r = step(s, { type: "solicitar_cotizacion", integrationAvailable: false, consent: true }, person("tesoreria"));
    expect(r.ok).toBe(false);
    expect(r.state.status).toBe("propuesta_preparada");
    expect(r.reason).toMatch(/integración pendiente/);
  });

  test("never marks confirmed without documentary evidence", () => {
    const sent: ApprovalState = { ...INITIAL_APPROVAL, status: "enviada_a_contraparte" };
    expect(step(sent, { type: "confirmar", evidence: null }, person("tesoreria")).ok).toBe(false);
  });

  test("a stop blocks every later step and every step is logged", () => {
    const stopped = step(INITIAL_APPROVAL, { type: "detener" }, person("cfo")).state;
    const r = step(stopped, { type: "analizar" }, person("analista"));
    expect(r.ok).toBe(false);
    expect(r.state.log).toHaveLength(2);
    expect(INITIAL_APPROVAL.log).toHaveLength(0);
  });

  test("limits flag excess and keep the counterparty pending", () => {
    const l = checkLimits({ operationMxn: 7e6, clientMxn: 1e6, currencyMxn: { CNY: 1e6, USD: 1e6 }, counterpartyMxn: null });
    expect(l.find((x) => x.id === "op")?.status).toBe("excedido");
    expect(l.find((x) => x.id === "cpty")?.status).toBe("pendiente");
  });
});

describe("premium and incentive", () => {
  test("indicative premium adds up and every component names what it needs", () => {
    const p = indicativePremium({ ...DEMO_INPUT });
    const sum = p.components.reduce((a, c) => a + c.mxn, 0);
    expect(p.totalMxn).toBeCloseTo(sum, 6);
    expect(p.components.every((c) => c.mxn >= 0 && c.needs.length > 0)).toBe(true);
    expect(p.pctOfExposure).toBeGreaterThan(0);
    expect(p.pctOfExposure).toBeLessThan(0.05);
  });

  test("incentives respect the 1,000 MXN cap and B is recommended first", () => {
    const opts = compareIncentives(DEMO_INCENTIVE, { spot: 2.6389, threshold: 2.7, vol: 0.117, days: 60 });
    expect(opts.every((o) => o.expectedPerOpMxn <= 1000)).toBe(true);
    expect(opts.find((o) => o.id === "C")!.expectedPerOpMxn).toBeLessThan(1000);
    expect(RECOMMENDED_INCENTIVE).toBe("B");
  });
});

describe("reports", () => {
  test("label the simulation and never claim a hedge is in place", () => {
    const a = analyzeOperation();
    const p = indicativePremium({ ...DEMO_INPUT });
    const text = buildCommitteeReport(a, p, INITIAL_APPROVAL, []) + buildClientSummary(a, p);
    expect(text).toMatch(/SIMULACIÓN — NO ES COTIZACIÓN OPERABLE/);
    expect(text).not.toMatch(/garantizad|\basegurad[oa]s?\b|cubierto al 100/i);
  });
});
