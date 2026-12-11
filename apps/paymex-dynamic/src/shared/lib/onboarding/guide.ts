/**
 * Guía «Cómo usar la plataforma»: 12 pasos cortos. Cada paso declara si funciona en esta demo,
 * si solo se simula o si todavía no existe, para no prometer integraciones que no hay.
 */
import type { ExperienceProfile } from "./experience";

export type StepStatus = "disponible" | "simulado" | "no-implementado";

export const STEP_STATUS_LABEL: Readonly<Record<StepStatus, string>> = Object.freeze({
  disponible: "Disponible en esta demo",
  simulado: "Solo simulación",
  "no-implementado": "No implementado todavía",
});

export type AnchorKey = keyof ExperienceProfile["anchors"];

export interface GuideStep {
  n: number;
  title: string;
  body: string;
  status: StepStatus;
  /** Por qué el paso tiene ese estado (obligatorio si no está disponible). */
  statusNote?: string;
  /** Sección de la página donde se practica el paso. */
  anchor?: AnchorKey;
  /** Términos del glosario que conviene entender en este paso. */
  terms: readonly GuideTerm[];
}

export type GuideTerm = "exposure" | "vol" | "forward" | "future" | "option" | "swap" | "premium" | "var" | "es" | "counterparty";

export const GUIDE_STEPS: readonly GuideStep[] = Object.freeze([
  { n: 1, title: "Elige Importación o Exportación", body: "Si pagas en otra moneda, importas; si cobras en otra moneda, exportas. El riesgo va en sentidos opuestos.", status: "disponible", anchor: "operation", terms: ["exposure"] },
  { n: 2, title: "Escribe moneda, monto y fecha", body: "Moneda (USD o CNY), monto de la factura y días hasta el pago o cobro. El ejemplo ya viene lleno: puedes editarlo.", status: "disponible", anchor: "operation", terms: ["exposure"] },
  { n: 3, title: "Indica tu presupuesto, si lo conoces", body: "El tipo de cambio con el que planeaste la compra o venta. Sirve para ver si un escenario rompe tu margen.", status: "disponible", anchor: "operation", terms: [] },
  { n: 4, title: "Adjunta factura, contrato u orden de compra", body: "Pay Mex leerá los documentos para no pedirte dos veces el mismo dato.", status: "no-implementado", statusNote: "La carga de archivos no existe en esta demo. No subas documentos reales aquí.", terms: [] },
  { n: 5, title: "Pay Mex valida y calcula tu exposición", body: "Revisa que los datos tengan sentido y convierte la operación a pesos con el tipo de referencia y su fecha.", status: "simulado", statusNote: "Usa supuestos de mercado de demostración, no una fuente conectada.", anchor: "operation", terms: ["exposure", "vol"] },
  { n: 6, title: "Revisa escenarios y sensibilidad", body: "Favorable, central y adverso. Son rangos bajo supuestos explícitos, no un pronóstico.", status: "simulado", anchor: "scenarios", terms: ["vol", "var", "es"] },
  { n: 7, title: "Compara alternativas", body: "Cobertura natural, forward, opción, futuro o swap, solo cuando aplican a tu operación.", status: "simulado", anchor: "alternatives", terms: ["forward", "option", "future", "swap"] },
  { n: 8, title: "Revisa costos, garantías y riesgo residual", body: "Cuánto cuesta cada alternativa, qué garantía pide, qué liquidez exige, cuándo vence y qué riesgo queda.", status: "simulado", anchor: "alternatives", terms: ["premium", "counterparty"] },
  { n: 9, title: "Envía el análisis a aprobación humana", body: "Una persona autorizada revisa y aprueba. Ningún agente decide ni contrata por ti.", status: "simulado", statusNote: "El flujo de aprobación es demostrativo: no se envía a nadie.", anchor: "approval", terms: [] },
  { n: 10, title: "Solicita cotización a una contraparte habilitada", body: "Solo una institución autorizada puede cotizar un precio real.", status: "no-implementado", statusNote: "No hay integración real con contrapartes. La demo no pide ni recibe cotizaciones.", terms: ["counterparty"] },
  { n: 11, title: "Confirma solo con documentación de la contraparte", body: "Una operación existe cuando la contraparte la confirma por escrito, no cuando lo dice una pantalla.", status: "no-implementado", statusNote: "La demo nunca muestra una operación confirmada.", terms: ["counterparty"] },
  { n: 12, title: "Consulta seguimiento y conciliación", body: "Estado de la revisión, vencimientos y conciliación del resultado contra lo planeado.", status: "simulado", statusNote: "El seguimiento muestra estados de ejemplo; no hay conciliación con bancos.", terms: [] },
]);

export const GUIDE_LENGTH = GUIDE_STEPS.length;

/** Índice válido dentro de la guía (0 … n−1). */
export function clampStep(index: number): number {
  if (!Number.isFinite(index)) return 0;
  return Math.min(Math.max(Math.trunc(index), 0), GUIDE_LENGTH - 1);
}

/** Progreso de 0 a 1 para la barra: el primer paso ya cuenta como avance. */
export function guideProgress(index: number): number {
  return (clampStep(index) + 1) / GUIDE_LENGTH;
}

export function nextStep(index: number): number {
  return clampStep(index + 1);
}

export function previousStep(index: number): number {
  return clampStep(index - 1);
}

export function isLastStep(index: number): boolean {
  return clampStep(index) === GUIDE_LENGTH - 1;
}

/** Cuántos pasos funcionan, cuántos se simulan y cuántos faltan: se muestra al inicio de la guía. */
export function statusSummary(steps: readonly GuideStep[] = GUIDE_STEPS): Record<StepStatus, number> {
  return steps.reduce<Record<StepStatus, number>>(
    (acc, s) => ({ ...acc, [s.status]: acc[s.status] + 1 }),
    { disponible: 0, simulado: 0, "no-implementado": 0 },
  );
}
