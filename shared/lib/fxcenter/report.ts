/** Reportes de texto (Markdown) para compartir con CFO, comité de riesgos, auditoría y jurídico. Se generan en el navegador; no se envían a ningún servidor. */
import { AS_OF_LABEL, DATA_SOURCE, DEMO_CASE, SIM_LABEL } from "./case";
import type { FxAnalysis } from "./engine";
import type { PremiumBreakdown } from "./premium";
import { STATUS_LABEL, type ApprovalState, type LimitCheck } from "./approval";

const mxn = (x: number) => `$${Math.round(x).toLocaleString("es-MX")} MXN`;
const signed = (x: number) => `${x >= 0 ? "+" : "−"}${mxn(Math.abs(x))}`;

function header(title: string): string[] {
  return [`# ${title}`, "", `> **${SIM_LABEL}.** Supuestos al ${AS_OF_LABEL}. Fuente: ${DATA_SOURCE}.`, ""];
}

function scenarioLines(a: FxAnalysis): string[] {
  const unit = `MXN por ${a.input.currency}`;
  return (["favorable", "central", "adverse"] as const).map((k) => {
    const s = a.scenarios[k];
    const name = { favorable: "Favorable", central: "Central", adverse: "Adverso" }[k];
    return `| ${name} | ${s.rate.toFixed(4)} ${unit} | ${mxn(s.valueMxn)} | ${signed(s.vsReferenceMxn)} | ${signed(s.vsBudgetMxn)} |`;
  });
}

/** Resumen para que el cliente lo comparta con su CFO (Link C). */
export function buildClientSummary(a: FxAnalysis, premium: PremiumBreakdown): string {
  const { side, currency, amount, dueDays } = a.input;
  return [
    ...header("Resumen de exposición cambiaria · Pay Mex"),
    `- Operación: ${side === "import" ? "pago" : "cobro"} de ${amount.toLocaleString("es-MX")} ${currency} en ${dueDays} días.`,
    `- Tipo de referencia: ${a.reference.toFixed(4)} MXN por ${currency} → valor indicativo ${mxn(a.exposureMxn)}.`,
    `- Peor escenario modelado (percentil 95): ${signed(a.scenarios.adverse.vsReferenceMxn)} frente a hoy.`,
    `- Prima indicativa de cobertura (no vinculante): ${mxn(premium.totalMxn)} (${(premium.pctOfExposure * 100).toFixed(2)} % del valor).`,
    "",
    "| Escenario | Tipo de cambio | Valor en MXN | vs. hoy | vs. presupuesto |",
    "|---|---|---|---|---|",
    ...scenarioLines(a),
    "",
    "Los escenarios no son predicciones. Pay Mex analiza y prepara decisiones; cualquier cobertura real se contrata con una contraparte autorizada, tras revisión jurídica y aprobación de una persona.",
  ].join("\n");
}

/** Reporte para comité de riesgos, CFO, auditoría y jurídico (Link B). */
export function buildCommitteeReport(a: FxAnalysis, premium: PremiumBreakdown, approval: ApprovalState, limits: readonly LimitCheck[]): string {
  const strategies = a.strategies.map((s) =>
    s.available && s.outcomes
      ? `| ${s.name} | ${mxn(s.outcomes.favorable)} | ${mxn(s.outcomes.central)} | ${mxn(s.outcomes.adverse)} | ${mxn(s.upfrontMxn)} | ${s.tail ? mxn(s.tail.es95) : "—"} | ${s.provider} |`
      : `| ${s.name} | — | — | — | — | — | ${s.availabilityNote} |`,
  );
  return [
    ...header(`Reporte de riesgo cambiario · ${DEMO_CASE.company}`),
    `**Estado:** ${STATUS_LABEL[approval.status]} · aprobaciones: ${approval.approvals.map((x) => x.role).join(", ") || "ninguna"} · revisión legal: ${approval.legalReviewed ? "registrada" : "pendiente"}.`,
    "",
    "## Exposición",
    `- ${a.input.amount.toLocaleString("es-MX")} ${a.input.currency} a ${a.input.dueDays} días · referencia ${a.reference.toFixed(4)} · ${mxn(a.exposureMxn)}.`,
    `- VaR 95 % ${mxn(a.tail.var95)} · Expected Shortfall 95 % ${mxn(a.tail.es95)} (horizonte ${a.input.dueDays} días; ${a.paths} trayectorias, semilla ${a.seed}). El VaR no es la pérdida máxima.`,
    "",
    "## Escenarios",
    "| Escenario | Tipo de cambio | Valor en MXN | vs. hoy | vs. presupuesto |",
    "|---|---|---|---|---|",
    ...scenarioLines(a),
    "",
    "## Alternativas (costo total en MXN por escenario)",
    "| Alternativa | Favorable | Central | Adverso | Costo inicial | ES 95 % | Contraparte |",
    "|---|---|---|---|---|---|---|",
    ...strategies,
    "",
    "## Prima indicativa (no vinculante)",
    ...premium.components.map((c) => `- ${c.label}: ${mxn(c.mxn)} — requiere: ${c.needs}.`),
    `- **Total:** ${mxn(premium.totalMxn)}.`,
    "",
    "## Límites",
    ...limits.map((l) => `- ${l.label}: ${l.status === "pendiente" ? "pendiente (sin contraparte asignada)" : `${mxn(l.usedMxn)} de ${mxn(l.limitMxn)} · ${l.status}`}.`),
    "",
    "## Bitácora",
    ...(approval.log.length ? approval.log.map((e) => `${e.seq}. ${e.actor} (${e.role}) · ${e.action} · ${e.result} · ${e.detail}`) : ["Sin eventos."]),
    "",
    "Pay Mex no es banco, casa de bolsa ni aseguradora. Este reporte no es una cotización ni una recomendación de inversión.",
  ].join("\n");
}
