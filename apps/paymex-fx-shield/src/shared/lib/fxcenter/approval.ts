/**
 * Flujo de aprobación con segregación de funciones y doble autorización.
 * Ningún estado se alcanza sin una persona; «confirmada por tercero» exige evidencia documental de la contraparte.
 */
import type { Currency } from "./case";

export type OpStatus = "por_analizar" | "en_revision" | "propuesta_preparada" | "enviada_a_contraparte" | "confirmada_por_tercero";
export type Role = "analista" | "tesoreria" | "cfo" | "legal";

export const STATUS_LABEL: Record<OpStatus, string> = {
  por_analizar: "Por analizar",
  en_revision: "En revisión",
  propuesta_preparada: "Propuesta preparada",
  enviada_a_contraparte: "Enviada a contraparte",
  confirmada_por_tercero: "Confirmada por tercero",
};

export const ROLE_LABEL: Record<Role, string> = { analista: "Analista", tesoreria: "Tesorería", cfo: "CFO", legal: "Legal" };

export interface Person {
  id: string;
  name: string;
  role: Role;
}

export const DEMO_PEOPLE: readonly Person[] = Object.freeze([
  { id: "u-ana", name: "Analista de riesgos (demo)", role: "analista" },
  { id: "u-tes", name: "Tesorería (demo)", role: "tesoreria" },
  { id: "u-cfo", name: "Dirección de Finanzas (demo)", role: "cfo" },
  { id: "u-leg", name: "Jurídico (demo)", role: "legal" },
]);

export interface AuditEntry {
  seq: number;
  actor: string;
  role: Role;
  action: string;
  result: "ok" | "rechazado";
  detail: string;
}

export interface ApprovalState {
  status: OpStatus;
  preparedBy: string | null;
  approvals: { personId: string; role: Role }[];
  legalReviewed: boolean;
  stopped: boolean;
  log: AuditEntry[];
}

export const INITIAL_APPROVAL: ApprovalState = Object.freeze({ status: "por_analizar", preparedBy: null, approvals: [], legalReviewed: false, stopped: false, log: [] }) as ApprovalState;

export type ApprovalAction =
  | { type: "analizar" }
  | { type: "enviar_a_aprobacion" }
  | { type: "aprobar" }
  | { type: "revision_legal" }
  | { type: "solicitar_cotizacion"; integrationAvailable: boolean; consent: boolean }
  | { type: "confirmar"; evidence: string | null }
  | { type: "detener" };

export const REQUIRED_APPROVER_ROLES: readonly Role[] = ["tesoreria", "cfo"];

export interface StepResult {
  state: ApprovalState;
  ok: boolean;
  reason: string;
}

function record(state: ApprovalState, person: Person, action: string, ok: boolean, detail: string, patch: Partial<ApprovalState> = {}): StepResult {
  const entry: AuditEntry = { seq: state.log.length + 1, actor: person.name, role: person.role, action, result: ok ? "ok" : "rechazado", detail };
  return { state: { ...state, ...(ok ? patch : {}), log: [...state.log, entry] }, ok, reason: detail };
}

/** Transición inmutable: devuelve un estado nuevo y deja constancia en la bitácora, también de los rechazos. */
export function step(state: ApprovalState, action: ApprovalAction, person: Person): StepResult {
  if (state.stopped && action.type !== "detener") return record(state, person, action.type, false, "Flujo detenido por una persona: nadie puede avanzar.");
  switch (action.type) {
    case "analizar":
      if (state.status !== "por_analizar") return record(state, person, action.type, false, "La operación ya fue analizada.");
      return record(state, person, action.type, true, "Análisis ejecutado por los agentes; queda en revisión humana.", { status: "en_revision" });
    case "enviar_a_aprobacion":
      if (person.role !== "analista") return record(state, person, action.type, false, "Solo el analista prepara la propuesta.");
      if (state.status !== "en_revision") return record(state, person, action.type, false, "Primero hay que analizar la operación.");
      return record(state, person, action.type, true, "Propuesta preparada y enviada a aprobación humana.", { status: "propuesta_preparada", preparedBy: person.id });
    case "aprobar": {
      if (state.status !== "propuesta_preparada") return record(state, person, action.type, false, "No hay propuesta preparada que aprobar.");
      if (!REQUIRED_APPROVER_ROLES.includes(person.role)) return record(state, person, action.type, false, `${ROLE_LABEL[person.role]} no tiene permiso de aprobación.`);
      if (person.id === state.preparedBy) return record(state, person, action.type, false, "Segregación de funciones: quien prepara no aprueba.");
      if (state.approvals.some((x) => x.personId === person.id || x.role === person.role)) return record(state, person, action.type, false, "Esa firma ya consta; se requiere otra persona con otro rol.");
      return record(state, person, action.type, true, "Aprobación registrada.", { approvals: [...state.approvals, { personId: person.id, role: person.role }] });
    }
    case "revision_legal":
      if (person.role !== "legal") return record(state, person, action.type, false, "Solo Jurídico registra la revisión legal.");
      if (state.status !== "propuesta_preparada") return record(state, person, action.type, false, "No hay propuesta que revisar.");
      return record(state, person, action.type, true, "Revisión legal registrada (preliminar, sin dictamen definitivo).", { legalReviewed: true });
    case "solicitar_cotizacion": {
      const missing = REQUIRED_APPROVER_ROLES.filter((r) => !state.approvals.some((x) => x.role === r));
      if (state.status !== "propuesta_preparada") return record(state, person, action.type, false, "La propuesta aún no está lista.");
      if (missing.length > 0) return record(state, person, action.type, false, `Falta aprobación de: ${missing.join(", ")}.`);
      if (!state.legalReviewed) return record(state, person, action.type, false, "Falta la revisión legal.");
      if (!action.consent) return record(state, person, action.type, false, "Falta el consentimiento del cliente para compartir datos.");
      if (!action.integrationAvailable) return record(state, person, action.type, false, "Función de demostración / integración pendiente: no se envió nada a ninguna contraparte.");
      return record(state, person, action.type, true, "Solicitud enviada a contraparte autorizada.", { status: "enviada_a_contraparte" });
    }
    case "confirmar":
      if (state.status !== "enviada_a_contraparte") return record(state, person, action.type, false, "No hay solicitud enviada a contraparte.");
      if (!action.evidence) return record(state, person, action.type, false, "Sin confirmación documental de la contraparte no se marca como confirmada.");
      return record(state, person, action.type, true, `Confirmada con evidencia: ${action.evidence}.`, { status: "confirmada_por_tercero" });
    case "detener":
      return record(state, person, action.type, true, "Flujo detenido.", { stopped: true });
  }
}

export interface Limits {
  perOperationMxn: number;
  perClientMxn: number;
  perCurrencyMxn: Record<Exclude<Currency, "MXN">, number>;
  perCounterpartyMxn: number;
}

export const DEMO_LIMITS: Limits = Object.freeze({ perOperationMxn: 6_000_000, perClientMxn: 12_000_000, perCurrencyMxn: { CNY: 7_000_000, USD: 6_000_000 }, perCounterpartyMxn: 5_000_000 });

export interface LimitCheck {
  id: string;
  label: string;
  usedMxn: number;
  limitMxn: number;
  status: "dentro" | "excedido" | "pendiente";
}

export function checkLimits(input: { operationMxn: number; clientMxn: number; currencyMxn: Record<"CNY" | "USD", number>; counterpartyMxn: number | null }, limits: Limits = DEMO_LIMITS): LimitCheck[] {
  const row = (id: string, label: string, used: number, limit: number): LimitCheck => ({ id, label, usedMxn: used, limitMxn: limit, status: used <= limit ? "dentro" : "excedido" });
  return [
    row("op", "Por operación", input.operationMxn, limits.perOperationMxn),
    row("client", "Por cliente", input.clientMxn, limits.perClientMxn),
    row("cny", "Por divisa · CNY", input.currencyMxn.CNY, limits.perCurrencyMxn.CNY),
    row("usd", "Por divisa · USD", input.currencyMxn.USD, limits.perCurrencyMxn.USD),
    input.counterpartyMxn === null
      ? { id: "cpty", label: "Por contraparte", usedMxn: 0, limitMxn: limits.perCounterpartyMxn, status: "pendiente" }
      : row("cpty", "Por contraparte", input.counterpartyMxn, limits.perCounterpartyMxn),
  ];
}
