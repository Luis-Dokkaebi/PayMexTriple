/**
 * Motor de simulación de agentes autorrecursivos.
 * Un orquestador descompone la intención y despliega subagentes, que despliegan sub-subagentes hasta tareas atómicas.
 * La recursión tiene presupuesto (profundidad, nodos, costo); si se excede, el motor se detiene y pide confirmación.
 */
import { POLICY } from "../governance/policies";

export interface AgentSpec {
  id: string;
  label: string;
  kind: "orchestrator" | "agent" | "task";
  /** Costo estimado de la tarea en USD (demostrativo). */
  cost?: number;
  children?: AgentSpec[];
}

export type AgentEvent =
  | { type: "spawn"; id: string; parent: string | null; label: string; kind: AgentSpec["kind"]; depth: number }
  | { type: "done"; id: string }
  | { type: "budget_exceeded"; id: string; reason: string };

export interface Budget {
  maxDepth: number;
  maxNodes: number;
  maxCostUsd: number;
}

export interface RunResult {
  events: AgentEvent[];
  nodes: number;
  costUsd: number;
  maxDepthReached: number;
  halted: boolean;
}

const DEFAULT_TASK_COST = 0.004;

export function defaultBudget(): Budget {
  return { ...POLICY.recursion };
}

/** Ejecuta la recursión en profundidad y devuelve la secuencia de eventos (pura, determinista). */
export function runOrchestrator(root: AgentSpec, budget: Budget = defaultBudget()): RunResult {
  const events: AgentEvent[] = [];
  const state = { nodes: 0, cost: 0, maxDepth: 0, halted: false };

  function spawn(spec: AgentSpec, parent: string | null, depth: number): void {
    if (state.halted) return;
    const nextCost = state.cost + (spec.cost ?? DEFAULT_TASK_COST);
    const reason =
      depth > budget.maxDepth
        ? `Profundidad ${depth} supera el máximo de ${budget.maxDepth}`
        : state.nodes + 1 > budget.maxNodes
          ? `Se alcanzó el máximo de ${budget.maxNodes} agentes`
          : nextCost > budget.maxCostUsd
            ? `Costo estimado supera USD ${budget.maxCostUsd}`
            : null;
    if (reason) {
      state.halted = true;
      events.push({ type: "budget_exceeded", id: spec.id, reason });
      return;
    }
    state.nodes += 1;
    state.cost = nextCost;
    state.maxDepth = Math.max(state.maxDepth, depth);
    events.push({ type: "spawn", id: spec.id, parent, label: spec.label, kind: spec.kind, depth });
    (spec.children ?? []).forEach((c) => spawn(c, spec.id, depth + 1));
    if (!state.halted) events.push({ type: "done", id: spec.id });
  }

  spawn(root, null, 0);
  return { events, nodes: state.nodes, costUsd: state.cost, maxDepthReached: state.maxDepth, halted: state.halted };
}

/** Árbol de agentes para una intención de comercio (Trade + Risk). */
export function buildIntentTree(product: string): AgentSpec {
  const t = (id: string, label: string): AgentSpec => ({ id, label, kind: "task" });
  return {
    id: "root",
    label: `Raíz · «${product}»`,
    kind: "orchestrator",
    children: [
      {
        id: "A",
        label: "Orquestador A · Market Intelligence",
        kind: "orchestrator",
        children: [
          { id: "A1", label: "Señales sociales", kind: "agent", children: [t("A1a", "Videos"), t("A1b", "Comentarios")] },
          { id: "A2", label: "Búsquedas", kind: "agent" },
          { id: "A3", label: "Temporada", kind: "agent" },
          { id: "A4", label: "Competencia", kind: "agent" },
          { id: "A5", label: "Validador de evidencia", kind: "agent" },
        ],
      },
      {
        id: "B",
        label: "Orquestador B · Global Sourcing",
        kind: "orchestrator",
        children: [
          { id: "B1", label: "Proveedores", kind: "agent", children: [t("B1a", "China"), t("B1b", "Turquía"), t("B1c", "Brasil"), t("B1d", "México")] },
          { id: "B2", label: "MOQ y calidad", kind: "agent" },
          { id: "B3", label: "Logística", kind: "agent", children: [t("B3a", "Marítimo"), t("B3b", "Aéreo")] },
          { id: "B4", label: "Aduanas e impuestos", kind: "agent" },
        ],
      },
      {
        id: "R",
        label: "Pay Mex Risk · FX",
        kind: "orchestrator",
        children: [{ id: "R1", label: "Exposición", kind: "agent" }, { id: "R2", label: "Coberturas", kind: "agent" }],
      },
    ],
  };
}
