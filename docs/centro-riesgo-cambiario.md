# Centro de Riesgo Cambiario Pay Mex · México–China

> **SIMULACIÓN — NO ES COTIZACIÓN OPERABLE.** Todas las cifras de este documento salen del motor de la demo (`shared/lib/fxcenter/`) con los supuestos del 1 dic 2026 · 09:00 h (centro de México). No hay fuente de mercado conectada. Ningún agente ejecuta operaciones, aprueba ni mueve fondos.

Estructura de los tres links (misma operación demo, tres audiencias):

| Link | Etiqueta | Audiencia | Sección nueva |
|---|---|---|---|
| C · `paymex-dynamic` | Experiencia de cliente — C | Importador o exportador | `#mi-riesgo` (`RiskCalculator`) |
| B · `paymex-risk-treasury` | Tesorería y cumplimiento — B | Tesorería, CFO, jurídico, auditoría | `#centro` (`TreasuryCenter`, `ApprovalFlow`, `Compliance`, `IncentiveLab`) |
| A · `paymex-fx-shield` | Motor cuantitativo — A | Quant, validación de modelos | `#centro` (`QuantCenter`, `QuantGovernance`) |

Los links entre sitios solo navegan; no comparten sesión ni datos.

---

## 1. Auditoría de la versión anterior

| Hallazgo | Sitio | Riesgo | Corrección |
|---|---|---|---|
| «Operación asegurada» y «te devolvemos el monto total, aunque el peso suba, baje…» | A · `CheckoutFlow` | Promete un seguro o una garantía que nadie emite | «Protección preparada (simulación)» y escenario sin garantía |
| «Aquí ya te paga el futuro 1,100» | A · `RiskLoopDiagram` | Llama «futuro» a una posición genérica | «la posición de cobertura compensa 1,100» |
| «Asegurar un tipo de cambio…» | B · `page.tsx` | Lenguaje de seguro | «Fijar un tipo de cambio…» |
| Etiquetas de la escalera de madurez | Compartido | No coincidían con las audiencias | «Experiencia de cliente — C», «Tesorería y cumplimiento — B», «Motor cuantitativo — A» |
| Cifras sin fecha ni fuente | Los tres | Se leían como cotizaciones | Barra superior con entorno, fuente, hora de corte y etiqueta SIM en cada vista |
| Histórico dibujado sin fuente | — | Inventar historia | El gráfico deja el histórico vacío y rayado: «sin fuente conectada» |

Se conserva lo anterior (Incisos A/B/C, trazas de evolución, anexos) debajo del nuevo centro.

## 2. Flujos

**Cliente (C).** Explicación llana → formulario guiado (operación, moneda, monto, días; tipo de referencia con fuente y hora) → «Calcular mi riesgo» (valida monto > 0 y ≤ 100 M, plazo 1–366 días) → tres escenarios y abanico → puntos forward y prima indicativa no vinculante → «Comparar coberturas» → «Enviar a aprobación humana» → resumen para compartir (copiar o descargar .md) → «Preparar una revisión con un especialista» (formulario de piloto). El teléfono muestra el mismo recorrido en 5 pasos.

**Tesorería (B).** KPIs consolidados → calendario 30/60/90 → impacto en caja, COGS, margen y capital de trabajo → comparador → desglose de prima → límites → panel de decisión → aprobaciones con segregación de funciones → expediente, matriz de cumplimiento y validaciones pendientes → reporte de comité y bitácora (.json) → incentivo de $1,000. Teléfono: vista ejecutiva con firmas pendientes.

**Quant (A).** «Ejecutar análisis» enciende el grafo por capas topológicas (9 capas, 27 agentes) → ficha por agente (misión, entradas, salidas, métrica, evidencia, confianza, versión, límites, permisos) → abanicos por par → coherencia triangular y correlación → backtesting sintético → registro de modelos y reversión → comparador → metodología de prima y taxonomía de riesgos. Teléfono: exposición, VaR/ES, prima, escenarios y agentes participantes.

**Estados de la operación:** por analizar → en revisión → propuesta preparada → enviada a contraparte → confirmada por tercero. «Confirmada por tercero» exige evidencia documental; sin integración nunca se alcanza «enviada a contraparte».

**Estados de datos:** simulación, cargando, sin datos, error (AG-03 bloquea el cálculo, sin cifras parciales), dato vencido (aviso + opacidad). El estado «pendiente de aprobación» es el estado *propuesta preparada* con firmas faltantes.

## 3. Contratos de agentes (AG-00 … AG-26)

Todos comparten: versión `v1.0`, permisos `executeTrades: false`, `approve: false`, `moveFunds: false` (el tipo literal impide concederlos), y una salida `AgentRun { id, status, metric, evidence, confidence, lastRun }`. `executionLayers()` ordena por dependencias y falla si hay ciclos.

| Grupo | Agentes |
|---|---|
| G1 Orquestación y gobernanza | AG-00 Meta-orquestador · AG-01 Identidad de operación · AG-02 Validación documental · AG-03 Calidad de datos · AG-04 Políticas |
| G2 Actuaría y riesgo cuantitativo | AG-05 Exposición · AG-06 Volatilidad · AG-07 Escenarios · AG-08 Monte Carlo · AG-09 VaR y ES · AG-10 Correlación y riesgo cruzado |
| G3 Análisis técnico y fundamental | AG-11 Técnico · AG-12 Macroeconómico · AG-13 Política monetaria |
| G4 Geopolítica y cadena de suministro | AG-14 Geopolítica China–México · AG-15 Comercio y aranceles · AG-16 Continuidad logística |
| G5 Instrumentos y contrapartes | AG-17 Comparador · AG-18 Cotizaciones · AG-19 Contraparte · AG-20 Conciliación |
| G6 Auditoría, seguridad y aprendizaje | AG-21 Auditor de modelos · AG-22 Explicabilidad · AG-23 Ciberseguridad · AG-24 Auditoría · AG-25 Supervisión humana · AG-26 Aprendizaje controlado |

Advertencias honestas en la demo: AG-02 (OC-88 sin firmar), AG-06/11/12/13/14 (sin fuente de datos), AG-18/19 (sin integración ni contraparte verificada). AG-26 solo *propone*; promover un modelo exige validación y persona.

## 4. Matemáticas con ejemplo numérico

Supuestos: USD/MXN 19.00, USD/CNY 7.20, tasas MXN 9 %, USD 4 %, CNY 2 %, σ USD/MXN 12 %, σ USD/CNY 4 %, ρ 0.25. Operación: pago de CNY 1,800,000 a 60 días; presupuesto 2.70 MXN/CNY.

- **Cruce triangular:** CNY/MXN = 19.00 ÷ 7.20 = **2.638889**. Una captura con +0.3 % se desvía 30 pb y AG-04 la bloquea (tolerancia 10 pb).
- **Volatilidad del cruce:** σ² = 0.12² + 0.04² − 2·0.25·0.12·0.04 = 0.0136 → **σ = 11.66 %**.
- **Forward por paridad cubierta (ACT/360):** F = 2.638889 × (1 + 0.09·60/360) ÷ (1 + 0.02·60/360) = **2.669574**; puntos forward **+0.030685**.
- **Monte Carlo:** GBM bivariado con Cholesky, 5,000 trayectorias, semilla 20261201; CNY/MXN = USD/MXN ÷ USD/CNY.
- **Escenarios (p5 / p50 / p95):** 2.4637 / 2.6698 / 2.8805 → valor $4,434,638 / $4,805,616 / $5,184,986 MXN; contra hoy +$315,362 / −$55,616 / −$434,986.
- **Cola:** VaR 95 % **$434,986**; ES 95 % **$536,059** (60 días). El VaR no es la pérdida máxima.

| Alternativa | Favorable | Central | Adverso | ES 95 % | Residual |
|---|---|---|---|---|---|
| Sin cobertura | 4,434,638 | 4,805,616 | 5,184,986 | 536,059 | 100 % |
| Natural (C1, p = 0.8) | 4,479,224 | 4,798,226 | 5,127,395 | 468,457 | 87 % |
| Forward OTC | 4,805,233 | 4,805,233 | 4,805,233 | 55,233 | 0 % |
| Opción (prima 89,172) | 4,523,809 | 4,894,404 | 4,894,404 | 144,404 | 27 % |
| Futuro listado USD/MXN (25 contratos) | 4,672,618 | 4,803,809 | 4,934,019 | 213,453 | 40 % |
| Swap | No corresponde a un flujo único a 60 días | | | | |

El ES del forward no es cero porque se mide contra el tipo spot de hoy: el costo fijo del forward (puntos) se registra como pérdida frente a la referencia. El futuro USD/MXN deja abierto el riesgo base USD/CNY.

- **Backtesting (sintético, no validado):** 250 días de VaR/ES diario. Con volatilidad realizada igual a la del modelo, Kupiec y Z2 no rechazan; con volatilidad realizada 40 % mayor, ambos rechazan. Esto prueba el código, no el modelo.
- **Riesgos documentados:** modelo, datos, liquidez, base, contraparte, operativo y ciber (ver A · Taxonomía).

## 5. Prima indicativa (no vinculante)

prima = espejo + carga de modelo + contraparte + gastos + margen

| Componente | MXN | Necesita antes de usarse |
|---|---|---|
| Opción espejo (Garman-Kohlhagen, strike = forward) | 89,172 | Cotización real de contraparte autorizada |
| Carga de modelo (+2 pts de volatilidad) | 15,311 | Validación actuarial |
| Contraparte (PD 1 % × LGD 60 % × exposición esperada) | 89 | PD y LGD reales |
| Gastos | 1,500 | Costeo operativo |
| Margen comercial 15 % | 15,911 | Política comercial aprobada |
| **Total** | **121,982 (2.57 %)** | Excede el tope demo de $100,000: se muestra como «excede» |

## 6. Especificación del incentivo de hasta $1,000 MXN

Supuestos: 40 operaciones elegibles al mes, comisión de $4,000, 75 % verificadas, CAC base $9,000, 50 % clientes nuevos.

| Hipótesis | Costo por operación | Presupuesto mensual | CAC | Impacto en comisión | Abuso |
|---|---|---|---|---|---|
| A · Bono fijo | $1,000 | $20,000 | $10,000 | 12.5 % | alto |
| **B · Reembolso parcial de comisión** (mín($1,000; 20 % de la comisión)) | $800 | $24,000 | $10,200 | 15.0 % | medio |
| C · Compensación por desviación cambiaria (P(S_T > 2.70) ≈ 31 %) | ≈ $309 + cobertura espejo y reserva | ≈ $12,360 | ≈ $9,617 | ≈ 7.7 % | alto |

**Sugerencia:** piloto acotado con B, porque no crea una obligación ligada al tipo de cambio y su costo es fijo y verificable. C parece más barata, pero es un pasivo contingente con selección adversa que podría tratarse como derivado o seguro. Toda opción queda sujeta a revisión de abogados en México, del contador y del comité.

## 7. Matriz regulatoria y preguntas para abogados en México

| Tema | Postura de la demo | Pregunta para el despacho |
|---|---|---|
| Forwards OTC CNY/MXN y USD/MXN | Solo los celebra una entidad autorizada; Pay Mex no es contraparte | ¿Qué figura necesita Pay Mex para referir, comparar y transmitir solicitudes? ¿Aplica la normativa de Banxico sobre operaciones derivadas (Circular 4/2012) a la contraparte y cómo se documenta? |
| Comparador sin recomendación | No elige por el cliente | ¿Mostrar alternativas con cifras constituye asesoría de inversiones? ¿Qué leyendas exige? |
| Palabra «seguro» | Prohibida sin aseguradora emisora | ¿La hipótesis C del incentivo podría considerarse operación de seguro o garantía? |
| Publicidad y consumidor | Sin garantías; etiqueta SIM | ¿Qué requisitos de publicidad y de protección al usuario de servicios financieros aplican al sitio C? |
| Datos personales | Consentimiento explícito antes de compartir | Requisitos del aviso de privacidad y de la transferencia de datos a contrapartes y a terceros en China. |
| PLD / KYC | Pendiente de integración | ¿Pay Mex realiza actividad vulnerable o depende del KYC de la contraparte? |
| Incentivo B | Descuento sobre comisión | Tratamiento fiscal y contractual; ¿se requiere registro de la promoción? |
| Conservación de registros | Bitácora inmutable | Plazos y formato de conservación de bitácoras y expedientes. |

## 8. Modelo de datos y esquema de auditoría

```text
Operation   { id, side, currency, amount, dueDate, budgetRate, certainty, documents[], status: OpStatus }
Flow        { id, kind: pago|cobro, currency, amount, dueDays, certainty: contractual|probable|contingente, document }
MarketSnapshot { asOf, source, usdMxn, usdCny, rates{MXN,USD,CNY}, vols, rho, licence, stale: boolean }
Analysis    { operationId, snapshotId, modelVersion, paths, seed, scenarios, tail{var95, es95}, strategies[] }
AgentRun    { agentId, analysisId, version, status, metric, evidence, confidence, startedAt, finishedAt }
Approval    { operationId, preparedBy, approvals[{personId, role, at}], legalReviewed, stopped }
AuditEntry  { seq, at, actor, role, action, result: ok|rechazado, detail, prevHash, hash }
ModelVersion { id, parent, params, validation{kupiec, z2, reviewer}, state: candidato|aprobado|retirado, approvedBy }
```

La bitácora registra también los rechazos (p. ej., «Segregación de funciones: quien prepara no aprueba»). En producción: almacenamiento de solo anexado, encadenado por hash y con sello de tiempo.

## 9. Plan de integración

1. **Datos de mercado** con licencia (servidor; nunca llaves en el navegador). AG-01 marca frescura; si el dato vence, el estado «dato vencido» bloquea las decisiones.
2. **Contrapartes autorizadas** mediante API o canal formal, con contrato marco, consentimiento del cliente y límites. Hasta entonces el botón dice «Función de demostración / integración pendiente».
3. **Documentos** (proforma, factura, OC) con extracción citada (AG-02) y verificación humana.
4. **Banca y conciliación** (AG-20) para pasar a «confirmada por tercero» solo con confirmación documental.
5. **Identidad y permisos**: SSO, roles (analista, tesorería, CFO, legal), doble autorización y botón para detener.

## 10. Pruebas y criterios de aceptación

- Unitarias (Vitest, 160 en verde): cruce, CIP, volatilidad del cruce, Monte Carlo reproducible, VaR/ES, comparador, prima, incentivo, capas de agentes sin ciclos, permisos siempre `false`, máquina de aprobación (segregación, doble firma, legal, consentimiento, integración, evidencia, alto), límites y reportes sin palabras prohibidas.
- E2E (Playwright, local, 1440 / 1920 / 390 px): sin errores de consola ni desbordamiento horizontal; etiqueta SIM y navegación de las tres experiencias; C valida montos y recalcula en USD; en los tres sitios la solicitud de cotización se bloquea con explicación; B rechaza la autoaprobación, no envía a contraparte sin integración y no confirma sin evidencia; A ejecuta 27/27 agentes, muestra la advertencia de AG-02 y registra la reversión de modelo.
- Criterio de lenguaje: ningún texto visible afirma «asegurado», «garantizado» ni «futuro» para un forward OTC, salvo dentro de reglas que lo prohíben.

## 11. Plan por fases

| Fase | Alcance | Puerta de salida |
|---|---|---|
| 0 · Demo (actual) | Simulación en los tres links | Revisión del comité y de abogados |
| 1 · Datos | Fuente con licencia, servidor de cálculo, estados reales | Backtesting con datos reales, validación independiente |
| 2 · Piloto | 1–3 clientes, incentivo B limitado, reportes al comité | Dictamen legal y contable, KYC operativo |
| 3 · Contraparte | Integración con una institución autorizada; solicitudes con consentimiento | Contrato marco, límites, conciliación |
| 4 · Escala | Más pares y flujos recurrentes (swaps), aprendizaje controlado | Gobierno de modelos auditado |

No se publica en producción sin autorización expresa.
