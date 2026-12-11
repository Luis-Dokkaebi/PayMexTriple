/**
 * Configuración por experiencia (C abre la reunión, B cierra CFO/Legal, A cierra socio técnico/Quant).
 * Solo describe dónde vive cada función en cada sitio; no inventa integraciones.
 */
export type Experience = "A" | "B" | "C";

export interface ExperienceProfile {
  id: Experience;
  product: string;
  audience: string;
  /** Qué debe lograr el visitante en este sitio. */
  goal: string;
  /** Anclas reales de la página para «Ir a esta sección». */
  anchors: {
    operation: string;
    scenarios: string;
    alternatives: string;
    approval: string;
  };
  /** Nivel de detalle del teléfono: el cliente principiante no ve métricas avanzadas. */
  showAdvancedMetrics: boolean;
  /** Qué enfatiza la vista móvil para esta audiencia. */
  phoneFocus: string;
}

export const EXPERIENCE_PROFILES: Readonly<Record<Experience, ExperienceProfile>> = Object.freeze({
  C: {
    id: "C",
    product: "Pay Mex Dynamic",
    audience: "Cliente importador o exportador",
    goal: "Entender su operación, ver su exposición en pesos y preparar una revisión.",
    anchors: { operation: "#mi-riesgo", scenarios: "#mi-riesgo-escenarios", alternatives: "#mi-riesgo", approval: "#decision" },
    showAdvancedMetrics: false,
    phoneFocus: "Tres escenarios fáciles de entender y un próximo paso claro.",
  },
  B: {
    id: "B",
    product: "Pay Mex Risk & Treasury",
    audience: "CFO, Tesorería y Legal/Finanzas",
    goal: "Revisar exposición, caja, costos, límites, aprobaciones y documentación.",
    anchors: { operation: "#centro", scenarios: "#centro", alternatives: "#centro-comparar", approval: "#centro" },
    showAdvancedMetrics: true,
    phoneFocus: "Consulta ejecutiva y aprobación con doble firma, sin ejecutar operaciones.",
  },
  A: {
    id: "A",
    product: "Pay Mex FX Shield",
    audience: "Socio técnico / Quant",
    goal: "Inspeccionar datos, métodos, supuestos, pruebas, límites y auditoría.",
    anchors: { operation: "#centro", scenarios: "#centro", alternatives: "#centro", approval: "#centro" },
    showAdvancedMetrics: true,
    phoneFocus: "Supuestos, semilla, VaR/ES y riesgo residual visibles en Exposición, Escenarios y Alternativas.",
  },
});
