/** Definiciones cortas para tooltips: lenguaje llano, sin promesas. */
export const GLOSSARY = {
  var: "VaR 95 %: pérdida que no se supera en 95 de cada 100 escenarios del modelo, en el horizonte indicado. No es la pérdida máxima.",
  es: "Expected Shortfall 95 %: pérdida promedio en el peor 5 % de los escenarios. Mide la cola que el VaR no ve.",
  vol: "Volatilidad: cuánto suele moverse el tipo de cambio en un año, en %. Aquí es un supuesto, no un dato de mercado conectado.",
  points: "Puntos forward: diferencia entre el tipo forward y el spot; salen del diferencial de tasas entre las dos monedas, no de una predicción.",
  premium: "Prima: lo que se paga al inicio por una opción. Una prima indicativa es una estimación no vinculante; solo la contraparte cotiza la real.",
  margin: "Margen (colateral): dinero que exige el mercado o la contraparte como garantía; puede subir con llamadas de margen.",
  counterparty: "Riesgo de contraparte: que quien está del otro lado del contrato no cumpla. Un futuro lo reduce con cámara de compensación; un forward no.",
  basis: "Riesgo base: lo que queda sin cubrir cuando el instrumento no se mueve igual que la exposición (p. ej., cubrir CNY con un futuro de USD).",
  correlation: "Correlación: qué tanto se mueven juntos dos tipos de cambio. Cambia entre regímenes; no se asume constante.",
} as const;

export type GlossaryKey = keyof typeof GLOSSARY;
