/**
 * Video explicativo «Cómo Pay Mex calcula el riesgo cambiario».
 * El video NO existe todavía: aquí viven el guion, el storyboard, la transcripción y los subtítulos
 * derivados del guion, para que el reproductor funcione en cuanto se apruebe un MP4.
 */

export const VIDEO_TITLE = "Cómo Pay Mex calcula el riesgo cambiario";
export const VIDEO_SUBTITLE = "De una operación en moneda extranjera a escenarios, alternativas de cobertura y decisiones documentadas.";
export const VIDEO_PLACEHOLDER = "Video explicativo en preparación";
export const VIDEO_TARGET_SECONDS = { min: 90, max: 120 } as const;

/** Variable pública opcional con la URL del MP4 aprobado. Sin ella se muestra el aviso honesto. */
export const VIDEO_ENV_VAR = "NEXT_PUBLIC_PAYMEX_EXPLAINER_VIDEO_URL";

export interface VideoScene {
  n: number;
  title: string;
  /** Segundos desde el inicio. */
  start: number;
  end: number;
  narration: string;
  /** Qué se ve en pantalla (storyboard). */
  visuals: readonly string[];
}

export const VIDEO_SCENES: readonly VideoScene[] = Object.freeze([
  {
    n: 1, title: "El problema", start: 0, end: 13,
    narration: "En el comercio internacional, el precio acordado hoy no siempre será el costo final en pesos. Entre la orden de compra y la fecha de pago, el tipo de cambio puede moverse y afectar el margen.",
    visuals: ["Empresa mexicana que compra mercancía en China o exporta a otro mercado.", "Línea de tiempo: orden de compra → pago a 30, 60 o 90 días.", "El costo en pesos sube o baja con el tipo de cambio."],
  },
  {
    n: 2, title: "Hipótesis de Pay Mex", start: 13, end: 25,
    narration: "Nuestra hipótesis es que una empresa puede tomar mejores decisiones si identifica su exposición, mide escenarios con datos confiables y compara alternativas antes del vencimiento. No afirmamos que podamos predecir el tipo de cambio con certeza.",
    visuals: ["Tres pasos: identificar, medir, comparar.", "Rótulo: «No predecimos el tipo de cambio»."],
  },
  {
    n: 3, title: "Captura de la operación", start: 25, end: 38,
    narration: "Pay Mex parte de la operación: moneda, monto, fecha, contrato y flujos compensatorios. Distingue obligaciones confirmadas de estimaciones.",
    visuals: ["Ejemplo: pago a proveedor en China, CNY 1,800,000 a 60 días.", "Tipo de cambio con fuente y fecha visibles.", "Rótulo permanente: SIMULACIÓN."],
  },
  {
    n: 4, title: "Cálculo de riesgo", start: 38, end: 54,
    narration: "Los modelos no eliminan la incertidumbre. La hacen visible bajo supuestos explícitos. Pay Mex muestra rangos, escenarios y límites del análisis.",
    visuals: ["Exposición neta y volatilidad supuesta.", "Escenarios favorable, central y adverso; abanico Monte Carlo.", "VaR y Expected Shortfall al 95 % con sus supuestos.", "Riesgo de modelo y de contraparte."],
  },
  {
    n: 5, title: "Alternativas", start: 54, end: 67,
    narration: "Comparamos alternativas considerando costo, vencimiento, garantías, liquidez, flexibilidad y riesgo residual. La decisión depende de la operación y del perfil del cliente.",
    visuals: ["No cubrir · cobertura natural · forward · opción.", "Futuro listado y swap, solo si aplican.", "Columnas: costo, garantía, liquidez, riesgo residual."],
  },
  {
    n: 6, title: "Qué cobra Pay Mex y qué es una prima", start: 67, end: 83,
    narration: "Pay Mex debe separar claramente su tarifa de servicio del precio de una cobertura. Una prima de seguro solo puede llamarse así cuando existe un contrato de seguro emitido por una entidad autorizada. Una prima de opción no es una prima de seguro.",
    visuals: ["Cuatro cajas separadas: tarifa de servicio Pay Mex · prima de opción · costo de forward, futuro o swap · prima de póliza de una aseguradora autorizada."],
  },
  {
    n: 7, title: "Aprobación y ejecución", start: 83, end: 95,
    narration: "Los agentes analizan, comparan y documentan. No mueven dinero ni contratan instrumentos por su cuenta. Cualquier cobertura real requiere consentimiento del cliente, aprobación humana y una contraparte habilitada.",
    visuals: ["Agentes → reporte → persona que aprueba → contraparte habilitada.", "Candado: «Ningún agente mueve dinero»."],
  },
  {
    n: 8, title: "Las tres experiencias", start: 95, end: 108,
    narration: "Pay Mex convierte la exposición cambiaria en escenarios comprensibles, decisiones comparables y procesos trazables.",
    visuals: ["C: el cliente entiende su operación y abre la reunión.", "B: CFO y Legal/Finanzas revisan exposición, caja, costos, límites y documentación.", "A: el socio técnico inspecciona modelos, agentes, pruebas y auditoría."],
  },
]);

export function totalDuration(scenes: readonly VideoScene[] = VIDEO_SCENES): number {
  return scenes.length === 0 ? 0 : scenes[scenes.length - 1].end;
}

function vttTime(seconds: number): string {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const rest = ms % 1000;
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(rest, 3)}`;
}

/** Subtítulos WebVTT derivados del guion. Solo son válidos si el MP4 se graba con este mismo guion. */
export function toWebVTT(scenes: readonly VideoScene[] = VIDEO_SCENES): string {
  const cues = scenes.map((s) => `${s.n}\n${vttTime(s.start)} --> ${vttTime(s.end)}\n${s.narration}`);
  return ["WEBVTT", "", ...cues.flatMap((c) => [c, ""])].join("\n");
}

/** Transcripción legible: marca de tiempo, título de escena y narración. */
export function transcript(scenes: readonly VideoScene[] = VIDEO_SCENES): { time: string; title: string; text: string }[] {
  return scenes.map((s) => ({ time: vttTime(s.start).slice(3, 8), title: s.title, text: s.narration }));
}

/**
 * Acepta solo un MP4 por HTTPS o una ruta local del sitio. Cualquier otra cosa se ignora
 * y el sitio muestra «Video explicativo en preparación».
 */
export function resolveVideoSource(raw: string | undefined | null): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return /\.mp4$/i.test(value) ? value : null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && /\.mp4$/i.test(url.pathname) ? url.toString() : null;
  } catch {
    return null;
  }
}
