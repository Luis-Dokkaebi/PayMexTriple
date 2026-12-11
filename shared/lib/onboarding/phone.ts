/**
 * Estado de la «aplicación del teléfono» de demostración. Lógica pura (sin React) para poder probarla.
 * Nada aquí envía datos, guarda información ni confirma operaciones.
 */
import { DEMO_INPUT, type ForeignCurrency, type OperationInput } from "../fxcenter/engine";
import type { OperationSide } from "../fxcenter/case";

export const PHONE_SCREENS = Object.freeze([
  { id: "inicio", label: "Inicio" },
  // Contenido del Inciso de cada link (A, B o C): tesis, demo, agentes y teoremas.
  { id: "inciso", label: "Inciso" },
  { id: "operacion", label: "Operación" },
  { id: "exposicion", label: "Exposición" },
  { id: "escenarios", label: "Escenarios" },
  { id: "alternativas", label: "Alternativas" },
  { id: "resumen", label: "Resumen" },
  { id: "seguimiento", label: "Seguimiento" },
] as const);

export type PhoneScreen = (typeof PHONE_SCREENS)[number]["id"];

export const MAX_PHONE_AMOUNT = 100_000_000;
/** Tipo de presupuesto por defecto si el cliente no lo conoce (demo). */
export const DEFAULT_BUDGET: Readonly<Record<ForeignCurrency, number>> = Object.freeze({ CNY: 2.7, USD: 19.4 });
/** Cobro probable en CNY del caso demo: solo cuenta como cobertura natural si se importa en CNY. */
const DEMO_OFFSET_CNY = 300_000;

export interface PhoneDraft {
  side: OperationSide;
  currency: ForeignCurrency;
  amount: string;
  dueDays: string;
  /** Vacío = «no lo sé»: se usa el presupuesto por defecto. */
  budget: string;
}

export type ReviewState = "sin_solicitar" | "confirmando" | "registrada_en_demo";

export interface PhoneState {
  screen: PhoneScreen;
  draft: PhoneDraft;
  /** Operación validada que alimenta los cálculos. */
  applied: { side: OperationSide; currency: ForeignCurrency; amount: number; dueDays: number; budgetRate: number };
  errors: Partial<Record<"amount" | "dueDays" | "budget", string>>;
  review: ReviewState;
  reportGenerated: boolean;
}

export const INITIAL_DRAFT: PhoneDraft = Object.freeze({
  side: DEMO_INPUT.side,
  currency: DEMO_INPUT.currency,
  amount: String(DEMO_INPUT.amount),
  dueDays: String(DEMO_INPUT.dueDays),
  budget: String(DEMO_INPUT.budgetRate),
});

export const INITIAL_PHONE_STATE: PhoneState = Object.freeze({
  screen: "inicio",
  draft: INITIAL_DRAFT,
  applied: { side: DEMO_INPUT.side, currency: DEMO_INPUT.currency, amount: DEMO_INPUT.amount, dueDays: DEMO_INPUT.dueDays, budgetRate: DEMO_INPUT.budgetRate },
  errors: {},
  review: "sin_solicitar",
  reportGenerated: false,
}) as PhoneState;

function parseNumber(raw: string): number {
  return Number(raw.replace(/[,\s]/g, ""));
}

/** Valida el formulario y explica cómo corregir cada campo. */
export function validateDraft(d: PhoneDraft): { ok: true; value: PhoneState["applied"] } | { ok: false; errors: PhoneState["errors"] } {
  const errors: PhoneState["errors"] = {};
  const amount = parseNumber(d.amount);
  const dueDays = Number(d.dueDays);
  const budgetRaw = d.budget.trim();
  const budget = budgetRaw === "" ? DEFAULT_BUDGET[d.currency] : parseNumber(budgetRaw);
  if (!Number.isFinite(amount) || amount <= 0) errors.amount = "Escribe un monto mayor que cero, solo con números (por ejemplo 50000).";
  else if (amount > MAX_PHONE_AMOUNT) errors.amount = "La demo acepta hasta 100,000,000. Divide la operación si es mayor.";
  if (!Number.isInteger(dueDays) || dueDays < 1 || dueDays > 366) errors.dueDays = "Escribe un número entero de días entre 1 y 366 (por ejemplo 60).";
  if (!Number.isFinite(budget) || budget <= 0) errors.budget = "Escribe un tipo de cambio mayor que cero o deja el campo vacío si no lo conoces.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { side: d.side, currency: d.currency, amount, dueDays, budgetRate: budget } };
}

export type PhoneAction =
  | { type: "go"; screen: PhoneScreen }
  | { type: "next" }
  | { type: "back" }
  | { type: "edit"; patch: Partial<PhoneDraft> }
  | { type: "submit" }
  | { type: "generateReport" }
  | { type: "requestReview" }
  | { type: "cancelReview" }
  | { type: "confirmReview" }
  | { type: "reset" };

function screenIndex(screen: PhoneScreen): number {
  return PHONE_SCREENS.findIndex((s) => s.id === screen);
}

function move(state: PhoneState, delta: number): PhoneState {
  const i = Math.min(Math.max(screenIndex(state.screen) + delta, 0), PHONE_SCREENS.length - 1);
  return { ...state, screen: PHONE_SCREENS[i].id };
}

export function phoneReducer(state: PhoneState, action: PhoneAction): PhoneState {
  switch (action.type) {
    case "go":
      return { ...state, screen: action.screen };
    case "next":
      return move(state, 1);
    case "back":
      return move(state, -1);
    case "edit": {
      const draft = { ...state.draft, ...action.patch };
      // Al cambiar de moneda, el presupuesto anterior ya no tiene sentido: se propone el de la nueva moneda.
      const currencyChanged = action.patch.currency !== undefined && action.patch.currency !== state.draft.currency;
      return { ...state, draft: currencyChanged ? { ...draft, budget: String(DEFAULT_BUDGET[draft.currency]) } : draft };
    }
    case "submit": {
      const res = validateDraft(state.draft);
      if (!res.ok) return { ...state, errors: res.errors };
      // Datos nuevos invalidan reporte y solicitud previos: evita mostrar un resumen de otra operación.
      return { ...state, applied: res.value, errors: {}, screen: "exposicion", review: "sin_solicitar", reportGenerated: false };
    }
    case "generateReport":
      return { ...state, reportGenerated: true };
    case "requestReview":
      return state.review === "sin_solicitar" ? { ...state, review: "confirmando" } : state;
    case "cancelReview":
      return state.review === "confirmando" ? { ...state, review: "sin_solicitar" } : state;
    case "confirmReview":
      return state.review === "confirmando" ? { ...state, review: "registrada_en_demo", screen: "seguimiento" } : state;
    case "reset":
      return INITIAL_PHONE_STATE;
    default:
      return state;
  }
}

/** Convierte la operación validada en la entrada del motor de riesgo. */
export function toOperationInput(applied: PhoneState["applied"]): OperationInput {
  const hasDemoOffset = applied.currency === "CNY" && applied.side === "import";
  return {
    ...DEMO_INPUT,
    side: applied.side,
    currency: applied.currency,
    amount: applied.amount,
    dueDays: applied.dueDays,
    budgetRate: applied.budgetRate,
    offsetAmount: hasDemoOffset ? DEMO_OFFSET_CNY : 0,
  };
}

export type TrackStatus = "hecho" | "pendiente" | "no-disponible";

export interface TrackItem {
  label: string;
  status: TrackStatus;
  note: string;
}

/** Seguimiento honesto: nunca muestra una cotización, una contratación ni una conciliación que no ocurrió. */
export function trackingItems(state: PhoneState): TrackItem[] {
  return [
    { label: "Análisis generado", status: "hecho", note: "Calculado en tu navegador con supuestos de simulación." },
    {
      label: "Reporte",
      status: state.reportGenerated ? "hecho" : "pendiente",
      note: state.reportGenerated ? "Descargado en tu equipo. No se envió a nadie." : "Genéralo desde Resumen.",
    },
    {
      label: "Revisión humana",
      // Sigue pendiente aun «registrada»: en la demo nadie la recibe.
      status: "pendiente",
      note:
        state.review === "registrada_en_demo"
          ? "Registrada solo dentro de esta demostración: no se envió a ninguna persona. Para una revisión real usa el formulario de contacto."
          : "Aún no solicitada.",
    },
    { label: "Cotización con contraparte", status: "no-disponible", note: "Sin integración real con contrapartes habilitadas." },
    { label: "Confirmación de cobertura", status: "no-disponible", note: "Solo con documentación escrita de la contraparte. La demo nunca la muestra." },
    { label: "Conciliación", status: "no-disponible", note: "Sin conexión con bancos ni estados de cuenta." },
  ];
}
