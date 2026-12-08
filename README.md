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
npm test            # 55 pruebas unitarias (shared + lógica de Link C)
npm run coverage
npm run sync        # copia shared/ a las tres apps después de editarlo
cd apps/paymex-dynamic && npm install && npm run dev
```

## Despliegue

Cada app se despliega por separado desde su carpeta:

```bash
cd apps/paymex-fx-shield && npx vercel deploy --prod
```

## Reglas de contenido aplicadas

- Cada dato lleva etiqueta `Verificado`, `Estimado` o `Demostrativo`; no hay clientes, ventas, cotizaciones ni rendimientos inventados.
- Sin logotipos ni marcas de terceros; ilustraciones SVG propias.
- Aviso legal en el pie de página de los tres sitios.
- Ningún flujo mueve dinero: las acciones con dinero exigen aprobación humana y, aun aprobadas, la demo no ejecuta pagos.
