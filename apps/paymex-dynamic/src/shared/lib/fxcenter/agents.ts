/**
 * Arquitectura de agentes del Centro de Riesgo Cambiario: un equipo de análisis supervisado.
 * Ningún agente puede contratar, aprobar, transferir ni ejecutar coberturas: esos permisos no existen en el modelo de datos.
 */
import { AS_OF_ISO, DEMO_MARKET } from "./case";
import type { FxAnalysis } from "./engine";
import { triangularCheck } from "./engine";
import type { PremiumBreakdown } from "./premium";

export type AgentGroup = 1 | 2 | 3 | 4 | 5 | 6;
export type AgentStatus = "validado" | "en proceso" | "advertencia" | "crítico";

export const GROUP_NAMES: Record<AgentGroup, string> = {
  1: "Orquestación y gobernanza",
  2: "Actuaría y riesgo cuantitativo",
  3: "Análisis técnico y fundamental",
  4: "Geopolítica y cadena de suministro",
  5: "Instrumentos, contrapartes y ejecución asistida",
  6: "Auditoría, seguridad y aprendizaje controlado",
};

/** Permisos de cualquier agente. Literalmente `false`: el tipo impide concederlos. */
export interface AgentPermissions {
  readonly executeTrades: false;
  readonly approve: false;
  readonly moveFunds: false;
}

const NO_POWER: AgentPermissions = Object.freeze({ executeTrades: false, approve: false, moveFunds: false });

export interface AgentSpec {
  id: string;
  name: string;
  group: AgentGroup;
  mission: string;
  inputs: string[];
  outputs: string[];
  deps: string[];
  version: string;
  limits: string;
  permissions: AgentPermissions;
}

const a = (id: string, name: string, group: AgentGroup, mission: string, inputs: string[], outputs: string[], deps: string[], limits: string, version = "v1.0"): AgentSpec => ({
  id, name, group, mission, inputs, outputs, deps, version, limits, permissions: NO_POWER,
});

export const AGENTS: readonly AgentSpec[] = Object.freeze([
  a("AG-00", "Meta-orquestador FX", 1, "Recibe la operación, define subtareas, asigna agentes, consolida y registra trazabilidad.", ["Operación del cliente"], ["Plan de tareas", "Resultado consolidado"], [], "No toma custodia ni ejecuta transacciones."),
  a("AG-01", "Identidad de operación", 1, "Clasifica importación/exportación, monedas, montos y vencimientos; detecta faltantes y contradicciones.", ["Formulario", "Documentos"], ["Operación normalizada"], ["AG-00"], "No corrige datos sin avisar."),
  a("AG-02", "Validación documental", 1, "Extrae obligaciones, moneda, fecha, penalizaciones y términos citando documento y campo.", ["Proforma", "Orden de compra", "Factura", "Packing list"], ["Obligaciones con evidencia"], ["AG-01"], "Cita página y campo; no infiere cláusulas."),
  a("AG-03", "Calidad de datos", 1, "Verifica unidades, fechas, moneda, zona horaria, duplicados y consistencia.", ["Operación normalizada", "Supuestos de mercado"], ["Datos aptos para cálculo"], ["AG-01"], "Bloquea cálculos con datos críticos incompletos."),
  a("AG-04", "Políticas", 1, "Verifica límites, permisos, aprobaciones y políticas de riesgo; escala excepciones.", ["Política de riesgo", "Límites"], ["Excepciones escaladas"], ["AG-01"], "Escala a una persona autorizada; no aprueba."),
  a("AG-05", "Actuario de exposición", 2, "Exposición neta por divisa y vencimiento; distingue contractual, probable y contingente.", ["Calendario de flujos"], ["Exposición neta"], ["AG-02", "AG-03"], "No asume que un flujo probable ocurrirá."),
  a("AG-06", "Actuario de volatilidad", 2, "Estima volatilidad, compara ventanas y detecta cambios de régimen; documenta limitaciones.", ["Serie de precios", "Supuestos"], ["Volatilidad por par"], ["AG-03"], "Sin serie conectada usa supuestos rotulados."),
  a("AG-07", "Actuario de escenarios", 2, "Escenarios favorable, central y adverso; sensibilidad por monto, horizonte y FX.", ["Exposición", "Volatilidad", "Contexto macro"], ["Escenarios"], ["AG-05", "AG-06", "AG-10", "AG-12"], "No presenta escenarios como certezas."),
  a("AG-08", "Monte Carlo", 2, "Simula distribuciones con supuestos transparentes: trayectorias, semilla, distribución y límites.", ["Volatilidad", "Correlación"], ["Distribución de resultados"], ["AG-06", "AG-10"], "Evita precisión falsa: redondea y reporta semilla."),
  a("AG-09", "VaR y Expected Shortfall", 2, "Pérdida al 95 % con horizonte explícito; backtesting cuando hay datos.", ["Distribución de resultados"], ["VaR 95 %", "ES 95 %"], ["AG-07", "AG-08"], "VaR no es la pérdida máxima; depende del modelo."),
  a("AG-10", "Correlación y riesgo cruzado", 2, "USD/MXN, CNY/MXN y USD/CNY; coherencia triangular; correlación no constante.", ["Cotizaciones de los tres pares"], ["Correlación", "Chequeo triangular"], ["AG-03"], "No asume correlación fija entre regímenes."),
  a("AG-11", "Analista técnico", 3, "Tendencia, medias, soportes y momentum si hay datos suficientes.", ["Serie histórica"], ["Señales con incertidumbre"], ["AG-03"], "Ninguna señal es infalible."),
  a("AG-12", "Macroeconómico fundamental", 3, "Tasas, inflación, balanza comercial y liquidez con fuente oficial y fecha.", ["Publicaciones oficiales"], ["Contexto macro"], ["AG-00"], "Distingue hechos de interpretación."),
  a("AG-13", "Política monetaria", 3, "Banxico, Reserva Federal y Banco Popular de China: anuncios, tasas y calendarios.", ["Comunicados oficiales"], ["Calendario de decisiones"], ["AG-00"], "Solo fuentes oficiales con fecha."),
  a("AG-14", "Geopolítica China–México", 4, "Tensiones comerciales, sanciones, aranceles y eventos diplomáticos con fuente y jurisdicción.", ["Fuentes confiables"], ["Eventos con impacto"], ["AG-00"], "No convierte titulares en predicciones cambiarias."),
  a("AG-15", "Comercio y aranceles", 4, "Medidas comerciales, aduanas, tratados y requisitos de importación.", ["Fracción arancelaria", "Regulación"], ["Cambios relevantes"], ["AG-02"], "Escala cuestiones legales a especialistas."),
  a("AG-16", "Continuidad logística", 4, "Puertos, rutas, tiempos y riesgo de proveedor; separa impacto logístico del FX.", ["Embarque", "Proveedor"], ["Riesgo logístico"], ["AG-02"], "Un retraso se reporta como plazo, no como pronóstico FX."),
  a("AG-17", "Comparador de instrumentos", 5, "Explica forward, futuro, opción, swap y cobertura natural; verifica adecuación.", ["Escenarios", "VaR/ES", "Perfil del cliente"], ["Comparativa"], ["AG-05", "AG-09"], "No contrata ni recomienda por beneficio esperado."),
  a("AG-18", "Cotizaciones", 5, "Recibe cotizaciones solo por integraciones autorizadas; muestra proveedor, vigencia, bid/ask y comisiones.", ["Integración de contraparte"], ["Cotización con vigencia"], ["AG-17"], "Sin API: captura manual marcada como no verificada."),
  a("AG-19", "Contraparte", 5, "Revisa identidad, habilitación, documentación, límites y riesgo de contraparte.", ["Expediente de contraparte"], ["Dictamen preliminar"], ["AG-17"], "No certifica legalidad sin fuente y revisión humana."),
  a("AG-20", "Conciliación", 5, "Compara contrato, confirmación, liquidación y movimiento bancario.", ["Confirmación", "Estado de cuenta"], ["Estado conciliado"], ["AG-18", "AG-19"], "Solo marca «confirmada» con evidencia documental."),
  a("AG-21", "Auditor de modelos", 6, "Registra versión, parámetros, pruebas y resultados; detecta drift.", ["Modelos", "Backtests"], ["Registro de modelos"], ["AG-06", "AG-08", "AG-09"], "No promueve modelos; solo registra y alerta."),
  a("AG-22", "Explicabilidad", 6, "Explica por qué se generó cada escenario o alerta y sus variables influyentes.", ["Escenarios", "Comparativa"], ["Explicación"], ["AG-07", "AG-17"], "Muestra límites del modelo."),
  a("AG-23", "Ciberseguridad", 6, "Protege credenciales, APIs, datos y documentos con mínimo privilegio y cifrado.", ["Accesos", "Secretos"], ["Alertas de seguridad"], ["AG-00"], "Las llaves viven en backend, nunca en el navegador."),
  a("AG-24", "Auditoría", 6, "Bitácora protegida: usuario, hora, acción, aprobación, versión y evidencia.", ["Eventos de todos los agentes"], ["Bitácora"], ["AG-00"], "Solo agrega registros; no borra."),
  a("AG-25", "Supervisión humana", 6, "Enruta decisiones a personas con permisos y exige doble aprobación; permite detener el flujo.", ["Propuesta", "Excepciones"], ["Solicitudes de aprobación"], ["AG-04", "AG-17", "AG-19"], "Enruta y detiene; la aprobación es de personas."),
  a("AG-26", "Aprendizaje controlado", 6, "Propone mejoras de políticas y modelos a partir de resultados evaluados.", ["Registro de modelos", "Resultados"], ["Propuesta versionada"], ["AG-21"], "Nada llega a producción sin pruebas, aprobación, versión y rollback."),
]);

export interface AgentRun {
  id: string;
  status: AgentStatus;
  metric: string;
  evidence: string;
  confidence: number;
  lastRun: string;
}

/** Capas de ejecución (orden topológico): define el encendido secuencial del grafo. */
export function executionLayers(agents: readonly AgentSpec[] = AGENTS): string[][] {
  const done = new Set<string>();
  const layers: string[][] = [];
  let pending = agents.map((x) => x.id);
  while (pending.length > 0) {
    const ready = pending.filter((id) => (agents.find((x) => x.id === id)?.deps ?? []).every((d) => done.has(d)));
    if (ready.length === 0) throw new Error("Dependencias cíclicas entre agentes");
    layers.push(ready);
    ready.forEach((id) => done.add(id));
    pending = pending.filter((id) => !done.has(id));
  }
  return layers;
}

const mxn = (x: number) => `$${Math.round(x).toLocaleString("es-MX")} MXN`;

/** Resultado de una ejecución demostrativa: métricas tomadas del análisis real del motor, estados honestos sobre lo que falta. */
export function runAgents(analysis: FxAnalysis, premium: PremiumBreakdown): AgentRun[] {
  const tri = triangularCheck({ usdMxn: DEMO_MARKET.usdMxn, usdCny: DEMO_MARKET.usdCny, cnyMxn: analysis.reference });
  const layerOf = new Map(executionLayers().flatMap((ids, i) => ids.map((id) => [id, i] as const)));
  const at = (id: string) => new Date(new Date(AS_OF_ISO).getTime() + (layerOf.get(id) ?? 0) * 1200).toISOString();
  const forward = analysis.strategies.find((s) => s.id === "forward");
  const runs: Record<string, Omit<AgentRun, "id" | "lastRun">> = {
    "AG-00": { status: "validado", metric: `${AGENTS.length} agentes · ${executionLayers().length} capas`, evidence: "Plan de tareas registrado en bitácora", confidence: 0.95 },
    "AG-01": { status: "validado", metric: `Importación · ${analysis.input.amount.toLocaleString("es-MX")} ${analysis.input.currency} · ${analysis.input.dueDays} días`, evidence: "Formulario + proforma PI-2026-0417", confidence: 0.92 },
    "AG-02": { status: "advertencia", metric: "4 de 5 documentos con evidencia", evidence: "OC-88 sin firmar: el cobro C1 se trata como probable", confidence: 0.7 },
    "AG-03": { status: "validado", metric: "0 duplicados · zona horaria CST", evidence: "Unidades y fechas consistentes", confidence: 0.9 },
    "AG-04": { status: "validado", metric: "Dentro de límites por operación y divisa", evidence: "Política de riesgo demostrativa v1.0", confidence: 0.88 },
    "AG-05": { status: "validado", metric: `Exposición ${mxn(analysis.exposureMxn)}`, evidence: "Calendario de 5 flujos (3 contractuales)", confidence: 0.9 },
    "AG-06": { status: "advertencia", metric: `σ CNY/MXN ${(analysis.vol * 100).toFixed(1)} % (supuesto)`, evidence: "Sin serie histórica conectada: volatilidad de supuesto", confidence: 0.55 },
    "AG-07": { status: "validado", metric: `Adverso ${analysis.scenarios.adverse.rate.toFixed(4)} · central ${analysis.scenarios.central.rate.toFixed(4)}`, evidence: `Escenarios del ${analysis.scenarioKind}`, confidence: 0.75 },
    "AG-08": { status: "validado", metric: `${analysis.paths.toLocaleString("es-MX")} trayectorias · semilla ${analysis.seed}`, evidence: "GBM bivariado correlacionado (Cholesky)", confidence: 0.75 },
    "AG-09": { status: "validado", metric: `VaR 95 % ${mxn(analysis.tail.var95)} · ES ${mxn(analysis.tail.es95)}`, evidence: `Horizonte ${analysis.input.dueDays} días; backtest solo sintético`, confidence: 0.7 },
    "AG-10": { status: tri.consistent ? "validado" : "crítico", metric: `Triangular ${tri.deviationBps.toFixed(1)} pb · ρ ${DEMO_MARKET.rho}`, evidence: "Cruce implícito USD/MXN ÷ USD/CNY", confidence: 0.85 },
    "AG-11": { status: "advertencia", metric: "Sin datos suficientes", evidence: "Sin serie histórica conectada: no emite señales", confidence: 0.3 },
    "AG-12": { status: "advertencia", metric: "Diferencial de tasas MXN 9 % / CNY 2 % (supuesto)", evidence: "Fuentes oficiales pendientes de conexión", confidence: 0.5 },
    "AG-13": { status: "advertencia", metric: "Calendario de decisiones pendiente", evidence: "Sin fuente oficial conectada", confidence: 0.4 },
    "AG-14": { status: "advertencia", metric: "Sin eventos verificados", evidence: "No especula: espera fuentes con fecha y jurisdicción", confidence: 0.4 },
    "AG-15": { status: "en proceso", metric: "Fracción arancelaria por validar", evidence: "Escalado a especialista en comercio exterior", confidence: 0.5 },
    "AG-16": { status: "validado", metric: "Tránsito marítimo ≈ 35 días", evidence: "Supuesto de ruta Shenzhen–Manzanillo", confidence: 0.6 },
    "AG-17": { status: "validado", metric: `Forward ${forward ? mxn(forward.outcomes?.central ?? 0) : "—"} · 5 alternativas`, evidence: "Comparativa sin recomendación automática", confidence: 0.8 },
    "AG-18": { status: "advertencia", metric: "0 cotizaciones verificadas", evidence: "Sin integración de contraparte: SIMULACIÓN", confidence: 0.2 },
    "AG-19": { status: "advertencia", metric: "Sin contraparte verificada", evidence: "Habilitación pendiente de revisión humana", confidence: 0.2 },
    "AG-20": { status: "en proceso", metric: "Nada que conciliar", evidence: "Sin confirmación de contraparte", confidence: 0.9 },
    "AG-21": { status: "validado", metric: "Motor fxcenter v1.0 registrado", evidence: "Parámetros y semilla versionados", confidence: 0.85 },
    "AG-22": { status: "validado", metric: "Variables clave: σ, ρ, plazo", evidence: "Sensibilidad del escenario adverso", confidence: 0.8 },
    "AG-23": { status: "validado", metric: "0 llaves en el navegador", evidence: "Demo sin credenciales de mercado", confidence: 0.9 },
    "AG-24": { status: "validado", metric: "Bitácora de solo agregar", evidence: "Cada acción con usuario, hora y versión", confidence: 0.9 },
    "AG-25": { status: "en proceso", metric: "Doble aprobación requerida", evidence: "Tesorería + CFO; Legal revisa", confidence: 0.95 },
    "AG-26": { status: "en proceso", metric: `Propuesta: prima indicativa ${mxn(premium.totalMxn)}`, evidence: "Sin promoción a producción sin pruebas y rollback", confidence: 0.6 },
  };
  return AGENTS.map((spec) => ({ id: spec.id, lastRun: at(spec.id), ...runs[spec.id] }));
}
