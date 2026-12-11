<p><img src="brand/paymex-btc-logotipo.svg" alt="Paymex BTC" width="360"></p>

# PayMexTriple

Tres sitios independientes de Pay Mex, construidos a partir de la especificación «Pay Mex · Especificación para 3 links independientes (Vercel)». Cada uno es un proyecto Next.js 15 propio, desplegado como proyecto separado en Vercel.

| Link | Proyecto | URL | Pieza estrella |
|---|---|---|---|
| A | `apps/paymex-fx-shield` | https://paymex-fx-shield.vercel.app | Simulador de seguro FX (Monte Carlo) y motor de Markov animado |
| B | `apps/paymex-risk-treasury` | https://paymex-risk-treasury.vercel.app | Calculadora sin cobertura vs. forward vs. opción (Garman-Kohlhagen) |
| C | `apps/paymex-dynamic` | https://paymex-dynamic.vercel.app | Grafo de agentes recursivos, panel de evolución y gobernanza |

## Estructura

- `shared/` — código común (matemática FX, formatos, componentes UI, calculadora de coberturas). Es la fuente de verdad.
- `apps/*/src/shared/` — copia de `shared/` para que cada proyecto de Vercel sea autocontenido. Se regenera con `npm run sync`.
- `apps/paymex-dynamic/src/lib/` — motor de agentes (`agents/`), autoevolución (`evolution/`), gobernanza inmutable (`governance/`) y costo puesto (`trade/`).
- `apps/paymex-dynamic/src/data/demo/` — datos semilla, todos marcados como `Demostrativo`.

## Desarrollo

```bash
npm install
npm test            # 185 pruebas unitarias (shared + lógica de los tres links)
npm run coverage
npm run sync        # copia shared/ a las tres apps después de editarlo
cd apps/paymex-dynamic && npm install && npm run dev
```

## Despliegue

Cada app se despliega por separado desde su carpeta:

```bash
cd apps/paymex-fx-shield && npx vercel deploy --prod
```

## Empieza aquí: teléfono, guía y video (C, B y A)

El primer bloque de los tres sitios es `shared/components/onboarding/StartHere.tsx`, con:

- **Ver como aplicación del teléfono** (`PhoneAppModal.tsx`): teléfono de 440 px en escritorio y pantalla completa en móvil. Siete pantallas (Inicio, Operación, Exposición, Escenarios, Alternativas, Resumen, Seguimiento), botones Cerrar, Volver a escritorio y Reiniciar demo. Rótulo «Vista de demostración». La solicitud de revisión pide confirmación y no se envía a nadie; cotización, confirmación y conciliación aparecen como «No disponible».
- **Cómo usar la plataforma** (`HowToGuide.tsx`): 12 pasos con barra de progreso, Anterior / Siguiente / Saltar guía / Volver al inicio, glosario visible y ejemplo precargado. Cada paso dice si está disponible, simulado o no implementado. El avance no se guarda fuera de la página.
- **Video «Cómo Pay Mex calcula el riesgo cambiario»** (`ExplainerVideo.tsx`): no hay video grabado; se muestra «Video explicativo en preparación», guion, storyboard y transcripción. El reproductor (reproducir/pausar, subtítulos WebVTT derivados del guion, volumen y pantalla completa) se activa al definir `NEXT_PUBLIC_PAYMEX_EXPLAINER_VIDEO_URL` con un MP4 por HTTPS o una ruta local `/…mp4`, y volver a compilar.

La lógica pura vive en `shared/lib/onboarding/` (guía, estado del teléfono, guion del video) y tiene pruebas en `onboarding.test.ts`.

## Reglas de contenido aplicadas

- Cada dato lleva etiqueta `Verificado`, `Estimado` o `Demostrativo`; no hay clientes, ventas, cotizaciones ni rendimientos inventados.
- Sin logotipos ni marcas de terceros; ilustraciones SVG propias.
- Aviso legal en el pie de página de los tres sitios.
- Ningún flujo mueve dinero: las acciones con dinero exigen aprobación humana y, aun aprobadas, la demo no ejecuta pagos.
