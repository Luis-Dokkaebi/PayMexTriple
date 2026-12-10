/**
 * Caso único de demostración México–China, compartido por C → B → A para que una reunión recorra los tres sitios sin contradicciones.
 * SIMULACIÓN: ninguna cifra es una cotización operable ni proviene de una fuente de mercado conectada.
 */

export const SIM_LABEL = "SIMULACIÓN — NO ES COTIZACIÓN OPERABLE";
export const AS_OF_ISO = "2026-12-01T09:00:00-06:00";
export const AS_OF_LABEL = "1 dic 2026 · 09:00 h (centro de México)";
export const DATA_SOURCE = "Supuestos de demostración Pay Mex · sin fuente de mercado conectada";

export type Currency = "MXN" | "USD" | "CNY";
export type Pair = "USD/MXN" | "CNY/MXN" | "USD/CNY";
export type OperationSide = "import" | "export";
export type Certainty = "contractual" | "probable" | "contingente";

/** Supuestos de mercado de la simulación. Tasas simples anuales, convención ACT/360. */
export interface MarketAssumptions {
  usdMxn: number;
  usdCny: number;
  rMxn: number;
  rUsd: number;
  rCny: number;
  volUsdMxn: number;
  volUsdCny: number;
  /** Correlación de rendimientos logarítmicos USD/MXN vs USD/CNY. */
  rho: number;
}

export const DEMO_MARKET: MarketAssumptions = Object.freeze({
  usdMxn: 19.0,
  usdCny: 7.2,
  rMxn: 0.09,
  rUsd: 0.04,
  rCny: 0.02,
  volUsdMxn: 0.12,
  volUsdCny: 0.04,
  rho: 0.25,
});

export interface Flow {
  id: string;
  kind: "pago" | "cobro";
  currency: Exclude<Currency, "MXN">;
  amount: number;
  dueDays: number;
  certainty: Certainty;
  concept: string;
  document: string;
}

/** Calendario de flujos de la empresa demostrativa (importa componentes de China y exporta producto terminado). */
export const DEMO_FLOWS: readonly Flow[] = Object.freeze([
  { id: "P1", kind: "pago", currency: "CNY", amount: 1_800_000, dueDays: 60, certainty: "contractual", concept: "Componentes electrónicos · proveedor tipo en Shenzhen", document: "Proforma PI-2026-0417" },
  { id: "C1", kind: "cobro", currency: "CNY", amount: 300_000, dueDays: 60, certainty: "probable", concept: "Venta a distribuidor tipo en China", document: "Orden de compra OC-88 (sin firmar)" },
  { id: "P2", kind: "pago", currency: "USD", amount: 40_000, dueDays: 30, certainty: "contractual", concept: "Flete marítimo y agente de carga", document: "Cotización de flete FL-311" },
  { id: "C2", kind: "cobro", currency: "USD", amount: 250_000, dueDays: 60, certainty: "contractual", concept: "Exportación de producto terminado", document: "Factura #EX-2026-89" },
  { id: "P3", kind: "pago", currency: "CNY", amount: 600_000, dueDays: 90, certainty: "probable", concept: "Segundo pedido estimado", document: "Pronóstico de compras Q1" },
]);

/** La operación protagonista: el pago P1 en CNY a 60 días, con el cobro C1 como posible cobertura natural. */
export const DEMO_CASE = Object.freeze({
  company: "Importadora demostrativa del Bajío, S.A. de C.V.",
  operation: "Importación de componentes electrónicos desde China",
  side: "import" as OperationSide,
  currency: "CNY" as Exclude<Currency, "MXN">,
  amount: 1_800_000,
  dueDays: 60,
  functionalCurrency: "MXN" as Currency,
  /** Tipo de cambio de presupuesto anual de la empresa, MXN por CNY. */
  budgetRate: 2.7,
  /** Presupuesto máximo para costo de cobertura, MXN. */
  maxHedgeCostMxn: 100_000,
  riskTolerance: "moderada" as const,
  offsetFlowId: "C1",
  /** Probabilidad de que el cobro probable C1 se materialice (supuesto). */
  offsetProbability: 0.8,
});

export const PAIR_UNITS: Record<Pair, string> = { "USD/MXN": "MXN por USD", "CNY/MXN": "MXN por CNY", "USD/CNY": "CNY por USD" };
