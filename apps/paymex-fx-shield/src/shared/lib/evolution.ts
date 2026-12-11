/** Ciclo recursivo de autoevolución: desviación → mutación → verificación de invariantes → nueva política. */

export interface Invariant {
  id: string;
  label: string;
  value: number;
  limit: number;
  op: "<=" | ">=";
  /** Formato de presentación del valor y del límite. */
  unit?: string;
}

export interface InvariantResult extends Invariant {
  pass: boolean;
}

export function verifyInvariants(list: readonly Invariant[]): { results: InvariantResult[]; allPass: boolean } {
  const results = list.map((inv) => ({ ...inv, pass: inv.op === "<=" ? inv.value <= inv.limit : inv.value >= inv.limit }));
  return { results, allPass: results.every((r) => r.pass) };
}

/** v1.0 → v1.1 si la verificación pasa; si no, la política vigente se mantiene. */
export function bumpVersion(version: string, passed: boolean): string {
  const m = /^v(\d+)\.(\d+)$/.exec(version);
  if (!m) throw new Error(`Versión inválida: ${version}`);
  return passed ? `v${m[1]}.${Number(m[2]) + 1}` : version;
}

/** Mueve peso de una arista a otra sin mutar el original (redondeo a 1e-9). */
export function shiftWeight<T extends Record<string, number>>(weights: Readonly<T>, from: keyof T, to: keyof T, delta: number): T {
  const moved = Math.min(Math.max(delta, 0), weights[from]);
  const round = (x: number) => Math.round(x * 1e9) / 1e9;
  return { ...weights, [from]: round(weights[from] - moved), [to]: round(weights[to] + moved) };
}

export interface EvolutionCycle {
  deviation: string;
  mutation: string;
  invariants: InvariantResult[];
  allPass: boolean;
  from: string;
  to: string;
}
