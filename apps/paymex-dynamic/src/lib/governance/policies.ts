/**
 * Capa de gobernanza inmutable. Los agentes la consultan antes de cada acción, pero no pueden modificarla:
 * el objeto está congelado en profundidad y ninguna función del motor la recibe como escribible.
 */

export type ActionKind =
  | "read"
  | "compute"
  | "request_quote"
  | "save"
  | "add_to_cart"
  | "pay_supplier"
  | "contract_hedge"
  | "modify_policy";

export interface GovernancePolicy {
  readonly version: string;
  readonly recursion: { readonly maxDepth: number; readonly maxNodes: number; readonly maxCostUsd: number };
  readonly moneyActions: readonly ActionKind[];
  readonly forbiddenActions: readonly ActionKind[];
  readonly maxAutoAmountMxn: number;
  readonly authorizedCounterpartyTypes: readonly string[];
}

function deepFreeze<T>(obj: T): Readonly<T> {
  if (obj && typeof obj === "object") {
    Object.values(obj as Record<string, unknown>).forEach(deepFreeze);
    Object.freeze(obj);
  }
  return obj;
}

export const POLICY: GovernancePolicy = deepFreeze({
  version: "gov-2026.12",
  recursion: { maxDepth: 4, maxNodes: 40, maxCostUsd: 0.5 },
  moneyActions: ["pay_supplier", "contract_hedge"],
  forbiddenActions: ["modify_policy"],
  maxAutoAmountMxn: 0,
  authorizedCounterpartyTypes: ["Banco", "Intermediario autorizado"],
} as GovernancePolicy);

export interface Decision {
  allowed: boolean;
  requiresHumanApproval: boolean;
  reason: string;
}

export interface ActionContext {
  killSwitch: boolean;
  humanApproved?: boolean;
}

/** Evalúa una acción contra la política. El dinero siempre exige aprobación humana explícita. */
export function checkAction(action: ActionKind, ctx: ActionContext, policy: GovernancePolicy = POLICY): Decision {
  if (ctx.killSwitch) return { allowed: false, requiresHumanApproval: false, reason: "Interruptor de emergencia activo: todas las acciones detenidas." };
  if (policy.forbiddenActions.includes(action)) {
    return { allowed: false, requiresHumanApproval: false, reason: "La capa de gobernanza no puede ser modificada por agentes." };
  }
  if (policy.moneyActions.includes(action)) {
    if (!ctx.humanApproved) return { allowed: false, requiresHumanApproval: true, reason: "Acción con dinero: requiere aprobación humana explícita." };
    return { allowed: true, requiresHumanApproval: true, reason: "Aprobada por una persona; la ejecuta la entidad autorizada." };
  }
  return { allowed: true, requiresHumanApproval: false, reason: "Permitida por la política." };
}
