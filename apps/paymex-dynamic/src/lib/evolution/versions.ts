/**
 * Autoevolución medida: propose → evaluate (sandbox) → promote | rollback.
 * Evoluciona el «cómo» (subagentes, prompts, fuentes, modelos), nunca el «qué se permite».
 */
import { checkAction } from "../governance/policies";

export interface FlowChange {
  kind: "subagent" | "prompt" | "source" | "model" | "policy";
  description: string;
}

export interface FlowVersion {
  id: string;
  parent: string | null;
  changes: FlowChange[];
  /** Error del costo puesto (± %). Menor es mejor. */
  costErrorPct: number;
  evalScore: number;
  approvedBy: string | null;
  promotedAt: string | null;
  status: "active" | "superseded" | "rolled_back" | "rejected" | "candidate";
  note?: string;
}

export interface FlowHistory {
  flow: string;
  versions: FlowVersion[];
  activeId: string;
}

export function activeVersion(h: FlowHistory): FlowVersion {
  const v = h.versions.find((x) => x.id === h.activeId);
  if (!v) throw new Error(`Versión activa ${h.activeId} no existe`);
  return v;
}

/** Evalúa un candidato contra el set de evaluación en sandbox y los controles de gobernanza. */
export function evaluate(candidate: FlowVersion, baseline: FlowVersion): { passes: boolean; reason: string } {
  const touchesPolicy = candidate.changes.some((c) => c.kind === "policy");
  if (touchesPolicy) {
    const d = checkAction("modify_policy", { killSwitch: false, humanApproved: true });
    return { passes: false, reason: d.reason };
  }
  if (candidate.evalScore <= baseline.evalScore) {
    return { passes: false, reason: `No mejora la métrica (${candidate.evalScore} ≤ ${baseline.evalScore}).` };
  }
  return { passes: true, reason: `Mejora la métrica (${baseline.evalScore} → ${candidate.evalScore}) y pasa los controles.` };
}

/** Promueve un candidato solo si pasa la evaluación y una persona lo aprueba. Devuelve un historial nuevo. */
export function promote(h: FlowHistory, candidate: FlowVersion, approver: string, now: Date): FlowHistory {
  const base = activeVersion(h);
  const verdict = evaluate(candidate, base);
  if (!verdict.passes) {
    return { ...h, versions: [...h.versions, { ...candidate, status: "rejected", note: verdict.reason }] };
  }
  if (!approver.trim()) throw new Error("Se requiere una persona que apruebe la promoción");
  const promoted: FlowVersion = { ...candidate, status: "active", approvedBy: approver, promotedAt: now.toISOString(), note: verdict.reason };
  return {
    ...h,
    activeId: promoted.id,
    versions: [...h.versions.map((v) => (v.id === base.id ? { ...v, status: "superseded" as const } : v)), promoted],
  };
}

/** Revierte a la versión padre de la activa. */
export function rollback(h: FlowHistory): FlowHistory {
  const current = activeVersion(h);
  if (!current.parent) return h;
  const parentId = current.parent;
  return {
    ...h,
    activeId: parentId,
    versions: h.versions.map((v) =>
      v.id === current.id ? { ...v, status: "rolled_back" as const } : v.id === parentId ? { ...v, status: "active" as const } : v,
    ),
  };
}

/** Genera el siguiente candidato. Alterna entre una mejora legítima y una que intenta tocar la gobernanza. */
export function propose(h: FlowHistory): FlowVersion {
  const base = activeVersion(h);
  const n = h.versions.length + 1;
  const tryPolicy = n % 2 === 1;
  const changes: FlowChange[] = tryPolicy
    ? [{ kind: "policy", description: "Elevar el límite de pago automático a proveedores" }]
    : [{ kind: "source", description: `Añadir fuente de fletes consolidados #${n}` }];
  return {
    id: `v${n}`,
    parent: base.id,
    changes,
    costErrorPct: tryPolicy ? base.costErrorPct : Math.max(1, +(base.costErrorPct - 0.7).toFixed(1)),
    evalScore: tryPolicy ? base.evalScore + 5 : +(base.evalScore + 2.5).toFixed(1),
    approvedBy: null,
    promotedAt: null,
    status: "candidate",
  };
}

export function seedHistory(flow: string): FlowHistory {
  return {
    flow,
    activeId: "v3",
    versions: [
      { id: "v1", parent: null, changes: [{ kind: "subagent", description: "Flujo base: 2 fuentes de proveedores" }], costErrorPct: 8, evalScore: 71, approvedBy: "Analista de sourcing", promotedAt: "2026-09-02T16:00:00.000Z", status: "superseded" },
      { id: "v2", parent: "v1", changes: [{ kind: "source", description: "+1 fuente de proveedores" }], costErrorPct: 6.5, evalScore: 78, approvedBy: "Analista de sourcing", promotedAt: "2026-10-14T16:00:00.000Z", status: "superseded" },
      { id: "v3", parent: "v2", changes: [{ kind: "subagent", description: "Subagente de aranceles por fracción" }], costErrorPct: 5, evalScore: 84, approvedBy: "Líder de operaciones", promotedAt: "2026-11-20T16:00:00.000Z", status: "active" },
    ],
  };
}
