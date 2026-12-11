/**
 * Contenido de los Incisos A, B y C adaptado a la vista de teléfono.
 * Fuente: documentos «Inciso A/B/C» entregados por el cliente. Las promesas absolutas del texto
 * original (garantías, capital 100 % conservado) se presentan como hipótesis de trabajo, con su límite.
 */
import type { Experience } from "./experience";

export interface IncisoAgent {
  id: string;
  name: string;
  role: string;
}

export interface IncisoTheorem {
  id: string;
  name: string;
  /** Explicación en lenguaje simple. */
  plain: string;
  /** Fórmula en LaTeX (KaTeX). */
  tex: string;
}

export type IncisoEdge = readonly [string, string];

export interface IncisoShock {
  label: string;
  /** Aristas que se abren al vuelo (de, a). */
  edges: readonly IncisoEdge[];
  log: readonly string[];
}

export interface IncisoContent {
  code: Experience;
  title: string;
  tagline: string;
  thesis: string;
  hypotheses: readonly string[];
  agents: readonly IncisoAgent[];
  /** Flujo base (antes del choque). */
  baseEdges: readonly IncisoEdge[];
  shock: IncisoShock;
  theorems: readonly IncisoTheorem[];
  status: { implemented: readonly string[]; simulated: readonly string[]; pending: readonly string[] };
  anchors: { demo: string; agents: string; theorems: string };
}

export const INCISOS: Readonly<Record<Experience, IncisoContent>> = Object.freeze({
  C: {
    code: "C",
    title: "Software dinámico Trade + Risk",
    tagline: "Una sola pregunta: ¿qué quieres vender o comprar?",
    thesis:
      "El SaaS de menús rígidos y pantallas sueltas no sirve para el comercio internacional. Pay Mex parte de una sola intención y une en menos de un minuto Pay Mex Trade (demanda, fabricación global y costo puesto en México) con Pay Mex Risk (protección cambiaria).",
    hypotheses: [
      "Armar el flujo y la interfaz a partir de una intención en lenguaje natural, por ejemplo «botas para mujer».",
      "Ningún producto en tendencia se recomienda sin validar a la vez fabricante, MOQ, aduana y margen.",
      "Mostrar el valor completo a un inversionista en menos de un minuto; las matemáticas de Kiilonova quedan como respaldo bajo demanda.",
    ],
    agents: [
      { id: "A", name: "Orquestador A · Market Intelligence", role: "Tendencias sociales (TikTok, Instagram, Facebook), estacionalidad y competencia." },
      { id: "A1", name: "Subagente social", role: "Lee señales de demanda con etiqueta [Demostrativo]." },
      { id: "B", name: "Orquestador B · Global Sourcing", role: "Fabricantes en China, Turquía, Brasil y México: precio, MOQ y tiempos." },
      { id: "B1", name: "Subagente logístico", role: "Marítimo vs. aéreo, aranceles, impuestos y costo puesto en México." },
      { id: "R", name: "Pay Mex Risk", role: "Exposición cambiaria a 30/60/90 días y coberturas disponibles." },
    ],
    baseEdges: [["A", "A1"], ["B", "B1"]],
    shock: {
      label: "Simular pico de demanda navideña",
      edges: [["A", "B"], ["B", "R"], ["B1", "R"]],
      log: [
        "A detecta un pico en «botas para mujer» para Navidad y abre la arista A → B sin esperar su reporte.",
        "B revisa fabricación + transporte: el marítimo no llega antes del 15 de diciembre; el aéreo sí.",
        "B detecta que el fabricante cobra en USD a 60 días y abre la arista B → Risk.",
        "Risk incluye el costo del forward dentro del margen neto final.",
        "Autoevolución: se poda el proveedor que no llega a tiempo (demostrativo).",
      ],
    },
    theorems: [
      {
        id: "C.1",
        name: "Punto fijo semántico",
        plain: "Si cada vuelta del ciclo A ↔ B ↔ Risk acerca el resultado (contracción en la métrica de Wasserstein W₁), el ciclo converge a una sola oportunidad. En la app, un presupuesto de recursión garantiza que se detiene.",
        tex: "T = E\\circ F,\\quad T(x^*) = x^* \\iff \\text{Demanda}(x^*) \\bowtie \\text{Suministro}(x^*) \\bowtie \\text{RiesgoFX}(x^*)",
      },
      {
        id: "C.2",
        name: "Transporte óptimo del costo puesto",
        plain: "Compara barco, avión o proveedor regional sumando fabricación, flete, aranceles, impuestos y la penalización por llegar tarde a la temporada.",
        tex: "C^*(\\mu,\\nu)=\\inf_{\\gamma\\in\\Pi(\\mu,\\nu)}\\int \\big(c_{\\text{fab}}+c_{\\text{log}}+\\tau+\\delta\\big)\\,d\\gamma",
      },
      {
        id: "C.3",
        name: "Margen ajustado por riesgo cambiario",
        plain: "Solo es «oportunidad validada» si el margen esperado supera el mínimo y la pérdida de cola (CVaR 95 %) queda dentro del límite de riesgo.",
        tex: "\\mathbb{E}[M(\\pi^*)]\\ge M_{\\min}\\;\\land\\;\\text{CVaR}_{0.95}(-M(\\pi^*))\\le\\kappa",
      },
    ],
    status: {
      implemented: ["Costo puesto en México por proveedor y transporte", "Fecha límite para Navidad", "Exposición cambiaria a 30/60/90 días con supuestos explícitos"],
      simulated: ["Señales de tendencia (datos de ejemplo)", "Fabricantes y precios (demostrativos)", "Aristas y autoevolución del grafo"],
      pending: ["Conexión real a TikTok, Instagram o Facebook", "Conexión a Shopify o WooCommerce", "Cotizaciones reales de fabricantes y bancos"],
    },
    anchors: { demo: "#demo", agents: "#orquestadores", theorems: "#anexo" },
  },
  B: {
    code: "B",
    title: "Pay Mex Risk & Treasury",
    tagline: "Pay Mex orquesta; las instituciones habilitadas asumen el riesgo.",
    thesis:
      "Una venta internacional es rentable cuando el dinero se cobra conservando su poder adquisitivo. Pay Mex mide la exposición real, modela escenarios extremos y conecta cada factura con instituciones habilitadas mediante instrumentos regulados. No especula con el dinero del cliente ni asume riesgo de balance.",
    hypotheses: [
      "Cuantificar el costo de no cubrirse frente al costo de un forward, una opción o un collar.",
      "La cobertura protege aunque la predicción del tipo de cambio falle: la pérdida queda acotada por el strike más el costo conocido de la cobertura.",
      "Modelo de negocio sin riesgo de balance (orquestación, suscripción y diagnóstico), con ciberseguridad en 3 capas.",
    ],
    agents: [
      { id: "FX-00", name: "FX-00 · Orquestador maestro", role: "Coordina el estado global de la operación." },
      { id: "FX-01", name: "FX-01/02 · Extractor documental", role: "Lee facturas, contratos, moneda y vencimiento." },
      { id: "FX-03", name: "FX-03 · Motor de exposición", role: "Exposición neta por divisa y plazo." },
      { id: "FX-04", name: "FX-04 · Laboratorio estocástico", role: "Monte Carlo, estrés y escenarios de volatilidad." },
      { id: "FX-05", name: "FX-05 · Analista macro", role: "Construye distribuciones de escenarios macro y geopolíticos." },
      { id: "FX-06", name: "FX-06 · Simulador de instrumentos", role: "Forward vs. opción vs. collar vs. factoraje." },
      { id: "FX-07", name: "FX-07/08 · Contrapartes y CVA", role: "Cotiza con bancos e intermediarios y evalúa riesgo de contraparte." },
      { id: "FX-09", name: "FX-09/10 · Compliance y conciliación", role: "Valida autorizaciones y concilia el pago." },
    ],
    baseEdges: [["FX-00", "FX-01"], ["FX-01", "FX-03"], ["FX-03", "FX-04"], ["FX-04", "FX-06"], ["FX-06", "FX-07"], ["FX-07", "FX-09"]],
    shock: {
      label: "Simular alerta macro / volatilidad",
      edges: [["FX-05", "FX-04"], ["FX-05", "FX-06"], ["FX-04", "FX-07"]],
      log: [
        "FX-05 detecta un evento macro extremo e inyecta una actualización bayesiana directa a FX-04 y FX-06, sin reiniciar el flujo.",
        "FX-04 recalcula la volatilidad y abre la arista FX-04 → FX-07/08 para revisar margen y liquidez de la contraparte antes de cotizar.",
        "FX-06 vuelve a comparar forward, opción, collar y factoraje con los nuevos escenarios.",
        "FX-07/08 penaliza la cotización cuyo CVA supera el umbral de gobernanza y la bloquea antes de comprometer fondos.",
        "FX-09/10 registra la decisión para auditoría. Nada se ejecuta sin aprobación humana.",
      ],
    },
    theorems: [
      {
        id: "B.1",
        name: "Protección ante error de predicción",
        plain: "Con un forward o un put de strike K, la pérdida no supera (S₀ − K)·Q más el costo de la cobertura, sin importar si el dólar baja a 17 o sube a 21.",
        tex: "\\sup_{\\mathbb{P}^*}\\mathbb{P}^*\\big(L(\\pi,S_T) > (S_0-K)Q + c(\\pi)\\big) = 0",
      },
      {
        id: "B.2",
        name: "Optimización bajo CVaR (Rockafellar-Uryasev)",
        plain: "Elegir la mezcla de coberturas que minimiza la pérdida de cola con un presupuesto máximo de prima es un problema convexo y resoluble.",
        tex: "\\min_{\\pi,\\zeta}\\;\\zeta+\\tfrac{1}{1-\\alpha}\\,\\mathbb{E}\\big[(L(\\pi,S_T)-\\zeta)^+\\big]\\;\\text{s.a.}\\;c(\\pi)\\le B",
      },
      {
        id: "B.3",
        name: "Riesgo de contraparte bayesiano",
        plain: "La probabilidad de incumplimiento de cada banco se actualiza con nueva evidencia; si su CVA supera el umbral, la cotización se bloquea.",
        tex: "p(\\theta_k\\mid\\mathcal{D}_t)\\propto p(\\mathcal{D}_t\\mid\\theta_k)\\,p(\\theta_k\\mid\\mathcal{D}_{t-1})",
      },
    ],
    status: {
      implemented: ["Comparación sin cobertura, forward, opción, collar y factoraje", "VaR 95 % y CVaR (Expected Shortfall) por Monte Carlo", "Mezcla de coberturas con presupuesto de prima"],
      simulated: ["Contrapartes, PD y CVA (demostrativos)", "Alerta macro y aristas del grafo", "Modelo lognormal de volatilidad constante (no GARCH + HMM)"],
      pending: ["Cotizaciones reales con bancos o intermediarios", "Ejecución y liquidación de coberturas", "Conexión a ERP o banca"],
    },
    anchors: { demo: "#calculadora", agents: "#agentes", theorems: "#memorandum" },
  },
  A: {
    code: "A",
    title: "Motor cuantitativo FX y ciberdefensa",
    tagline: "Hipótesis: que el riesgo cambiario se pague a sí mismo.",
    thesis:
      "La pérdida cambiaria a 30, 60 y 90 días no es un costo natural del negocio sino una ineficiencia en la transferencia de riesgo. Hipótesis de trabajo: una cobertura sintética dinámica (swap, ETF inverso y futuro de commodity) puede compensar la caída del dólar y financiarse con el diferencial de mercado, protegida por agentes de ciberdefensa.",
    hypotheses: [
      "Detectar cambios de régimen en USD/MXN y en el activo subyacente antes de que se materialice la merma.",
      "Abrir aristas en tiempo real entre agentes actuariales, de geopolítica, de derivados y de ciberseguridad.",
      "Conservar el capital nominal del cliente con un excedente. Es una hipótesis: si la correlación se rompe, hay déficit y la app lo muestra.",
    ],
    agents: [
      { id: "A1", name: "A1 · Ingesta actuarial", role: "Lee la operación, por ejemplo USD 1,000,000 a 60 días." },
      { id: "A2", name: "A2 · Regímenes HMM-rugoso", role: "Clasifica el estado oculto del tipo de cambio." },
      { id: "A3", name: "A3 · Sensor geopolítico y caos", role: "Noticias, aranceles y exponentes de Lyapunov." },
      { id: "A4", name: "A4 · Estructurador sintético", role: "Swap, ETF inverso y futuro de commodity." },
      { id: "A5", name: "A5 · Ciberdefensa activa", role: "Sella respaldos, valida multifirma y bloquea transacciones anómalas." },
    ],
    baseEdges: [["A1", "A2"], ["A2", "A3"]],
    shock: {
      label: "Simular choque geopolítico / caída súbita del dólar",
      edges: [["A3", "A4"], ["A1", "A4"], ["A1", "A5"]],
      log: [
        "A3 dispara alerta de choque geopolítico: el exponente de Lyapunov supera el umbral.",
        "A3 abre la arista A3 → A4 para re-cubrir la posición.",
        "A1 no espera a A2: abre la arista A1 → A4 para recalcular el margen de garantía.",
        "A1 abre la arista A1 → A5: sellar bóvedas y validar multifirma antes de cualquier orden.",
        "A5 confirma integridad de respaldos. Ninguna orden se ejecuta en esta demo.",
      ],
    },
    theorems: [
      {
        id: "A.1",
        name: "Cobertura bajo volatilidad rugosa",
        plain: "Con volatilidad rugosa (Bergomi, Hurst H < ½), el agente A4 resuelve una ecuación HJB para decidir la proporción entre futuro de commodity y posición inversa en FX. Hipótesis de trabajo, no resultado validado.",
        tex: "\\inf_{\\pi\\in\\mathcal{A}}\\mathbb{E}\\Big[\\big((X_T^{\\pi}-KS_0)^-\\big)^2+\\lambda\\!\\int_0^T\\!\\|\\pi_t\\|^2dt\\Big]\\le\\varepsilon",
      },
      {
        id: "A.2",
        name: "Detección temprana de regímenes",
        plain: "Un filtro de Wonham estima la probabilidad de cada régimen (estable, volátil, caótico); si el exponente de Lyapunov supera el umbral, A3 abre la arista hacia A4.",
        tex: "d\\hat p_t^i=\\sum_j Q_{ji}\\hat p_t^j\\,dt+\\hat p_t^i\\,(h_i-\\bar h_t)^{\\top}\\Sigma^{-1}(dY_t-\\bar h_t\\,dt)",
      },
      {
        id: "A.3",
        name: "Juego de ciberdefensa (Nash-Isaacs)",
        plain: "Defensor (A5) contra atacante: con auditoría continua y respaldos inmutables, la probabilidad de exfiltración baja con la frecuencia de auditoría.",
        tex: "\\min_{u_D}\\max_{u_A}\\big\\{\\mathcal{L}^{u_D,u_A}V^*(x)+L(x,u_D,u_A)\\big\\}=0",
      },
    ],
    status: {
      implemented: ["Cartera sintética coherente con monto, plazo, tipo de cambio y activo", "Pérdida sin cobertura vs. resultado con motor, con déficit si ocurre"],
      simulated: ["Régimen, Hurst y Lyapunov sobre series sintéticas", "Aristas del grafo de agentes", "Estado de bóvedas y respaldos"],
      pending: ["Ejecución real de derivados", "Licencias de seguro o derivados y reservas reguladas", "Datos de mercado en vivo"],
    },
    anchors: { demo: "#tarjeta", agents: "#agentes", theorems: "#motor" },
  },
});

/** Aristas del choque abiertas tras `step` pasos del log (una arista por paso, hasta agotarlas). */
export function openShockEdges(content: IncisoContent, step: number): readonly IncisoEdge[] {
  const n = Math.max(0, Math.min(step, content.shock.edges.length));
  return content.shock.edges.slice(0, n);
}

/** Líneas de log visibles tras `step` pasos del choque. */
export function visibleShockLog(content: IncisoContent, step: number): readonly string[] {
  const n = Math.max(0, Math.min(step, content.shock.log.length));
  return content.shock.log.slice(0, n);
}
