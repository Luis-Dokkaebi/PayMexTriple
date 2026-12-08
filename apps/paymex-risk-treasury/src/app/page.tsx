import { SiteHeader } from "@/shared/components/SiteHeader";
import { Card, Section } from "@/shared/components/Section";
import { LegalFooter } from "@/shared/components/LegalFooter";
import { Tag } from "@/shared/components/Tag";
import { HedgeCalculator } from "@/shared/components/HedgeCalculator";
import { InterestForm } from "@/shared/components/InterestForm";
import { fmtMXN, fmtRate, fmtUSD } from "@/shared/lib/format";
import { AgentFlow } from "@/components/AgentFlow";
import { INSTRUMENTS } from "@/components/Instruments";

const NAV = [
  { href: "#problema", label: "Problema" },
  { href: "#producto", label: "Producto" },
  { href: "#agentes", label: "Agentes" },
  { href: "#calculadora", label: "Calculadora" },
  { href: "#riesgo", label: "Quién asume" },
  { href: "#ingresos", label: "Ingresos" },
];

const RATES = [19, 17, 16];

const MODULES = [
  { name: "Exposición FX", body: "Monedas, vencimientos y obligaciones.", kpi: "USD 412,000", sub: "3 monedas · 14 facturas" },
  { name: "Coberturas", body: "Alternativas de protección y contrapartes.", kpi: "3 alternativas", sub: "forward · opción · collar" },
  { name: "Escenarios", body: "Volatilidad y pérdidas potenciales.", kpi: "VaR 95 %: $612,000 MXN", sub: "horizonte 60 días" },
  { name: "Vencimientos", body: "Facturas, pagos y fechas de liquidación.", kpi: "5 en 30 días", sub: "2 cobros · 3 pagos" },
];

const MATH = [
  ["Cadenas de Markov", "Transiciones entre regímenes de mercado."],
  ["HMM", "Regímenes ocultos: estable / volátil / extremo."],
  ["GARCH", "Volatilidad que cambia en el tiempo."],
  ["Monte Carlo", "Miles de escenarios del tipo de cambio."],
  ["VaR", "Pérdida máxima esperada a un nivel de confianza."],
  ["Expected Shortfall", "Pérdida promedio en la cola de peores casos."],
  ["Optimización estocástica", "Elegir cuánto y cómo cubrir bajo incertidumbre."],
  ["Modelos bayesianos", "Actualizar creencias con datos nuevos."],
];

const ABSORBERS = [
  ["Bancos", "Forwards y opciones con clientes corporativos."],
  ["Intermediarios autorizados", "Casas de bolsa y entidades con autorización para derivados."],
  ["Fondos especializados", "Capital que asume riesgo FX bajo mandato."],
  ["Aseguradoras", "Una fluctuación cambiaria ordinaria no es automáticamente un seguro tradicional."],
];

const STAGES = [
  ["1. Orquestador", "Mide, compara y refiere; la institución contrata y asume el riesgo.", "Convenios de referencia, privacidad de datos."],
  ["2. Comisionista / agente", "Distribuye coberturas de una institución y cobra comisión.", "Figura jurídica y autorizaciones aplicables."],
  ["3. Vehículo de riesgo propio", "Asume riesgo con capital propio.", "Capital, reservas, licencias, gestión de liquidez, gobierno corporativo."],
];

const PLANS = [
  { name: "Básico", price: "$4,900 MXN / mes", items: ["Exposición FX de hasta 20 facturas", "Escenarios estándar", "Alertas de vencimiento"] },
  { name: "Pro", price: "$14,900 MXN / mes", items: ["Facturas ilimitadas", "Calculadora de cobertura y comparativa de contrapartes", "Conciliación y tesorería"] },
  { name: "Enterprise", price: "A la medida", items: ["Integración ERP", "Gobernanza y auditoría de agentes", "Soporte dedicado"] },
];

export default function Home() {
  return (
    <>
      <SiteHeader product="Risk & Treasury" nav={NAV} badge="Nueva línea de producto propuesta" />
      <main id="contenido">
        <section className="bg-pm-deep px-4 pb-24 pt-20 text-pm-paper">
          <div className="mx-auto max-w-6xl">
            <span className="inline-block rounded-full bg-pm-gold px-3 py-1 text-xs font-semibold text-pm-ink">Nueva línea de producto propuesta</span>
            <h1 className="mt-6 max-w-4xl text-balance text-4xl font-bold leading-tight sm:text-6xl">
              Vender es la mitad. Conservar el valor de lo que vendiste es la otra.
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-pm-paper/85">
              Pay Mex Risk detecta cuánto puedes perder por tipo de cambio, cuánto cuesta protegerte y qué institución puede asumir ese riesgo.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#calculadora" className="rounded-xl bg-pm-accent px-6 py-3 font-semibold text-pm-ink hover:brightness-110">Calcula tu exposición</a>
              <a href="#producto" className="rounded-xl border border-pm-paper/40 px-6 py-3 font-semibold hover:bg-white/10">Ver cómo funciona</a>
            </div>
            <p className="mt-10 max-w-xl text-sm text-pm-paper/70">Pay Mex <strong>orquesta</strong>: mide, compara y conecta. La institución autorizada <strong>asume el riesgo</strong>.</p>
          </div>
        </section>

        {/* 1 */}
        <Section id="problema" eyebrow="01" title="El problema: vender hoy y cobrar después">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <table className="w-full text-left">
                <caption className="p-4 text-left text-sm text-zinc-500">Valor de {fmtUSD(1000)} en pesos <Tag kind="Demostrativo" /></caption>
                <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-950">
                  <tr>
                    <th scope="col" className="px-4 py-3">Tipo de cambio al cobrar</th>
                    <th scope="col" className="px-4 py-3">Valor de {fmtUSD(1000)}</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {RATES.map((r) => (
                    <tr key={r} className="border-t border-zinc-200 dark:border-zinc-800">
                      <td className="px-4 py-3">{fmtRate(r)}</td>
                      <td className="px-4 py-3">{fmtMXN(1000 * r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-4 text-lg">
              <p className="text-2xl font-semibold">«No perdió dólares nominales: perdió valor en pesos respecto de lo que esperaba recibir.»</p>
              <p className="text-zinc-600 dark:text-zinc-300">El importador enfrenta el riesgo inverso: si el dólar sube, su mercancía le cuesta más pesos.</p>
            </div>
          </div>
        </Section>

        {/* 2 */}
        <Section id="instrumentos" eyebrow="02" title="Cómo se protege ese dinero" tone="muted">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INSTRUMENTS.map(({ key, name, body, tag, Art }) => (
              <li key={key}>
                <Card className="h-full">
                  <div className="text-zinc-500"><Art /></div>
                  <p className="mt-3 font-mono text-xs text-zinc-500">{key}</p>
                  <p className="font-semibold">{name}</p>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{body}</p>
                  <p className="mt-3 text-sm font-medium italic text-pm-deep dark:text-pm-accent">{tag}</p>
                </Card>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-300">
            Los futuros estandarizados existen, pero implican vencimientos, márgenes, ajustes diarios y riesgo de base.
          </p>
          <div className="mt-6 rounded-2xl bg-pm-ink p-6 text-pm-paper">
            <p className="text-2xl font-bold">«Asegurar un tipo de cambio no es apostar a que el dólar baje.»</p>
            <p className="mt-2 text-pm-paper/80">
              Una posición corta sin relación con la factura crea un riesgo adicional. <strong>Cobertura ≠ especulación</strong>: la cobertura
              compensa una exposición real y existente; la especulación crea una nueva.
            </p>
          </div>
        </Section>

        {/* 3 */}
        <Section id="producto" eyebrow="03" title="PAY MEX RISK — Protección inteligente del valor comercial">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((m) => (
              <li key={m.name}>
                <Card className="h-full">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{m.name}</p>
                    <Tag kind="Demostrativo" />
                  </div>
                  <p className="mt-1 text-sm text-zinc-500">{m.body}</p>
                  <p className="mt-4 font-mono text-lg font-semibold">{m.kpi}</p>
                  <p className="text-xs text-zinc-500">{m.sub}</p>
                </Card>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm italic text-zinc-500">
            Concepto de producto. No representa una cobertura financiera activa ni una integración bancaria verificada.
          </p>
        </Section>

        {/* 4 */}
        <Section id="agentes" eyebrow="04" title="El flujo de los agentes (FX-00 → FX-10)" tone="muted">
          <AgentFlow />
        </Section>

        {/* 5 */}
        <Section id="matematicas" eyebrow="05" title="Las matemáticas que realmente necesitamos">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MATH.map(([n, b]) => (
              <li key={n} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                <p className="font-mono text-sm font-semibold">{n}</p>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{b}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-2xl font-semibold">«Los modelos estiman riesgos; los contratos de cobertura determinan qué protección existe realmente.»</p>
          <p className="mt-3 text-zinc-600 dark:text-zinc-300">
            La cobertura debe funcionar incluso cuando la predicción falla. La geopolítica alimenta escenarios, no predicciones mágicas.
          </p>
        </Section>

        {/* 6 */}
        <Section
          id="calculadora"
          eyebrow="06 · Calculadora de decisión"
          title="Costo de no cubrirse vs. forward vs. opción"
          intro="Primas por Garman-Kohlhagen y escenarios Monte Carlo calculados en tu navegador. Cambia volatilidad o plazo: la opción se encarece con ambos."
          tone="muted"
        >
          <HedgeCalculator idPrefix="rt" />
        </Section>

        {/* 7 */}
        <Section id="riesgo" eyebrow="07" title="¿Quién absorbe el riesgo?">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ABSORBERS.map(([n, b]) => (
              <li key={n}>
                <Card className="h-full">
                  <p className="font-semibold">{n}</p>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{b}</p>
                  <p className="mt-3 text-xs text-zinc-500">Tipo de contraparte · sin acuerdos firmados</p>
                </Card>
              </li>
            ))}
          </ul>
          <h3 className="mt-12 text-xl font-semibold">Ruta regulatoria en 3 etapas</h3>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-900">
                <tr>
                  <th scope="col" className="px-4 py-3">Etapa</th>
                  <th scope="col" className="px-4 py-3">Rol de Pay Mex</th>
                  <th scope="col" className="px-4 py-3">Requiere</th>
                </tr>
              </thead>
              <tbody>
                {STAGES.map(([e, r, q], i) => (
                  <tr key={e} className={`border-t border-zinc-200 dark:border-zinc-800 ${i === 0 ? "bg-pm-accent/10" : ""}`}>
                    <th scope="row" className="px-4 py-3 font-semibold">{e}{i === 0 && <span className="ml-2 text-xs font-normal text-pm-deep dark:text-pm-accent">(punto de partida)</span>}</th>
                    <td className="px-4 py-3">{r}</td>
                    <td className="px-4 py-3">{q}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* 8 */}
        <Section id="ingresos" eyebrow="08" title="Modelo de ingresos" tone="muted">
          <div className="grid gap-4 md:grid-cols-3">
            {PLANS.map((p, i) => (
              <Card key={p.name} className={i === 1 ? "border-2 border-pm-deep dark:border-pm-accent" : ""}>
                <div className="flex items-center justify-between">
                  <p className="font-semibold">Suscripción Risk · {p.name}</p>
                  <Tag kind="Estimado" />
                </div>
                <p className="mt-3 font-mono text-2xl font-bold">{p.price}</p>
                <ul className="mt-4 space-y-1 text-sm text-zinc-600 dark:text-zinc-300">
                  {p.items.map((it) => <li key={it}>· {it}</li>)}
                </ul>
              </Card>
            ))}
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Card>
              <p className="font-semibold">Diagnóstico de exposición</p>
              <p className="mt-1 font-mono">$25,000 MXN · pago único</p>
              <div className="mt-2"><Tag kind="Estimado" /></div>
            </Card>
            <Card>
              <p className="font-semibold">Fee tecnológico a instituciones</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">Por originación, cuando la estructura legal lo permita.</p>
            </Card>
            <Card>
              <p className="font-semibold">Conciliación, tesorería y gestión documental</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">Servicios operativos recurrentes.</p>
            </Card>
          </div>
          <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-300">
            Comparativa transparente al usuario: costo de no cubrirse vs. forward vs. prima de opción (ver calculadora).
          </p>
          <p className="mt-3 rounded-xl border-l-4 border-pm-gold bg-amber-50/60 p-4 text-sm dark:bg-amber-950/20">
            <strong>Regla:</strong> no prometer «te devolvemos tus mismos pesos» sin definir moneda, importe, plazo, responsable y qué pasa si la
            contraparte incumple.
          </p>
        </Section>

        {/* 9 */}
        <Section id="ciber" eyebrow="09" title="Ciberseguridad: tres capas">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["Preventiva", "Inventario, identidades, mínimo privilegio, MFA, segmentación, gestión de vulnerabilidades."],
              ["Recuperación", "Respaldos cifrados, inmutables y aislados; pruebas de restauración periódicas."],
              ["Ejecución", "Revisión de código, monitoreo, detección de anomalías, gestión de secretos, auditoría de acciones de agentes."],
            ].map(([t, b]) => (
              <Card key={t}>
                <p className="font-semibold">{t}</p>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{b}</p>
              </Card>
            ))}
          </div>
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-300">Los agentes corrigen vulnerabilidades solo bajo autorización y en entornos controlados.</p>
        </Section>

        {/* 10 */}
        <Section id="arquitectura" eyebrow="10" title="Arquitectura de las dos empresas" tone="muted">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-2 border-pm-deep dark:border-pm-accent">
              <p className="font-mono text-xs uppercase tracking-wider text-pm-deep dark:text-pm-accent">PAY MEX</p>
              <p className="mt-1 text-lg font-semibold">Infraestructura de comercio internacional</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-zinc-100 p-4 dark:bg-zinc-800">
                  <p className="font-semibold">Pay Mex Trade</p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300">Tendencias, proveedores, importación, distribución.</p>
                </div>
                <div className="rounded-xl bg-pm-accent/15 p-4">
                  <p className="font-semibold">Pay Mex Risk</p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300">FX, tesorería, coberturas, riesgos.</p>
                </div>
              </div>
            </Card>
            <Card className="border-2 border-kiilo">
              <p className="font-mono text-xs uppercase tracking-wider text-kiilo dark:text-kiilo-light">KIILONOVA</p>
              <p className="mt-1 text-lg font-semibold">Arquitectura semántica de agentes</p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="rounded-lg bg-kiilo/10 px-3 py-2">Gobernanza y auditoría</li>
                <li className="rounded-lg bg-kiilo/10 px-3 py-2">Modelos matemáticos</li>
                <li className="rounded-lg bg-kiilo/10 px-3 py-2">Seguridad transversal</li>
              </ul>
            </Card>
          </div>
        </Section>

        {/* 11 */}
        <Section id="memorandum" eyebrow="11 · Para el inversionista" title="14. PAY MEX RISK: proteger el valor de cada operación">
          <article className="max-w-3xl space-y-4 border-l-4 border-pm-deep pl-6 text-lg leading-relaxed dark:border-pm-accent">
            <p>
              Las empresas mexicanas que importan y exportan venden hoy y cobran o pagan entre 30 y 90 días después. En ese intervalo, el
              movimiento del tipo de cambio puede borrar el margen de una operación completa. La mayoría no mide esa exposición y, por lo
              tanto, no la gestiona.
            </p>
            <p>
              Pay Mex Risk es la tercera línea de negocio de Pay Mex: una infraestructura que lee facturas y contratos, calcula la exposición
              cambiaria, simula escenarios y compara alternativas de cobertura reales (forward, opción, collar y factoraje). Pay Mex
              orquesta; la contraparte autorizada asume el riesgo. Ningún agente contrata ni mueve fondos sin aprobación humana.
            </p>
            <p>
              El modelo de ingresos combina suscripción, diagnóstico y fees tecnológicos con instituciones, en una ruta regulatoria por
              etapas que empieza como orquestador.
            </p>
            <blockquote className="text-xl font-semibold italic">
              «Nuestra tesis es sencilla: no basta con ayudar a una empresa a vender internacionalmente. También debemos ayudarla a proteger el
              valor de lo que vende.»
            </blockquote>
          </article>
          <p className="mt-4 text-xs text-zinc-500">Texto del apartado basado en la Opción B; validar con el memorándum final.</p>
        </Section>

        {/* 12 */}
        <section id="piloto" aria-labelledby="piloto-title" className="bg-pm-deep px-4 py-20 text-pm-paper">
          <div className="mx-auto max-w-4xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-pm-gold">12 · Siguiente paso</p>
            <h2 id="piloto-title" className="mt-2 text-balance text-3xl font-bold sm:text-4xl">Piloto con un exportador real</h2>
            <p className="mt-4 text-lg text-pm-paper/85">
              Una factura, una fecha de cobro, una moneda, una exposición y una comparación entre no cubrirse, forward y opción.
            </p>
            <div className="mt-10"><InterestForm cta="Quiero ser empresa piloto" /></div>
          </div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}
