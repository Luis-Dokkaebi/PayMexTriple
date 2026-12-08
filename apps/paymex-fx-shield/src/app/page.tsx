import { SiteHeader } from "@/shared/components/SiteHeader";
import { Card, PrecisionNote, Section } from "@/shared/components/Section";
import { LegalFooter } from "@/shared/components/LegalFooter";
import { Tag } from "@/shared/components/Tag";
import { fmtMXN, fmtRate, fmtUSD } from "@/shared/lib/format";
import { ShieldSimulator } from "@/components/ShieldSimulator";
import { MarkovEngine } from "@/components/MarkovEngine";
import { CheckoutFlow } from "@/components/CheckoutFlow";
import { InterestForm } from "@/shared/components/InterestForm";
import { RiskLoopDiagram } from "@/components/RiskLoopDiagram";

const NAV = [
  { href: "#merma", label: "La merma" },
  { href: "#riesgo", label: "Cómo funciona" },
  { href: "#motor", label: "Motor" },
  { href: "#simulador", label: "Simulador" },
  { href: "#vision", label: "Visión" },
];

const BASE_USD = 10_000;
const AGREED = 19;
const MERMA = [
  { momento: "Se cierra la venta", rate: 19.0 },
  { momento: "Día 30", rate: 17.6 },
  { momento: "Día 60", rate: 17.0 },
  { momento: "Día 90", rate: 16.0 },
];

const ANSWERS = ["Permuta (swap)", "Prima (opción)", "Contrato tipo commodities (futuros)", "Mediadores de futuros electrónicos", "Alguien que «se coma» el riesgo"];

const MODELS = [
  { name: "IA / ML", body: "Aprende patrones del USD/MXN, flujos comerciales y señales de mercado." },
  { name: "Cadenas de Markov", body: "Probabilidad de pasar de un régimen de mercado a otro." },
  { name: "Modelos ocultos de Markov (HMM)", body: "Infieren el régimen oculto (estable, volátil, extremo) a partir de lo observable." },
  { name: "Agente geopolítico", body: "Lee eventos políticos, comerciales y macro que mueven el peso." },
  { name: "Señales caóticas", body: "«Encontrar un orden subyacente en el caos.»" },
];

export default function Home() {
  return (
    <>
      <SiteHeader product="FX Shield" nav={NAV} badge="Idea original" />
      <main id="contenido">
        {/* Hero */}
        <section className="relative overflow-hidden bg-pm-deep px-4 pb-24 pt-20 text-pm-paper">
          <HeroGlyph />
          <div className="relative mx-auto max-w-6xl">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-pm-gold">Pay Mex FX Shield</p>
            <h1 className="mt-4 max-w-4xl text-balance text-4xl font-bold leading-tight sm:text-6xl">
              Vendiste en dólares. Cobras en 60 días. ¿Cuánto vale tu dinero cuando llega?
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-pm-paper/85">
              Ningún importador ni exportador se está protegiendo. El dinero se les sale como agua. Pay Mex FX Shield te devuelve lo
              que pactaste, sin importar a dónde se mueva el tipo de cambio.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#simulador" className="rounded-xl bg-pm-accent px-6 py-3 font-semibold text-pm-ink hover:brightness-110">Asegura mi operación</a>
              <a href="#riesgo" className="rounded-xl border border-pm-paper/40 px-6 py-3 font-semibold hover:bg-white/10">Cómo funciona</a>
            </div>
          </div>
        </section>

        {/* 1. La merma */}
        <Section
          id="merma"
          eyebrow="01 · El dolor"
          title="La merma"
          intro="El exportador vende, paga todo lo que tiene que pagar y espera 20, 30, 60 y hasta 90 días a que «baje» el dinero. En ese tiempo el tipo de cambio se mueve y la ganancia se evapora. Lo ven como algo natural: ya se comen ese costo."
        >
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full min-w-[560px] text-left">
              <caption className="p-4 text-left text-sm text-zinc-500">
                Operación de {fmtUSD(BASE_USD)} pactada a {fmtRate(AGREED)} <Tag kind="Demostrativo" />
              </caption>
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-950">
                <tr>
                  <th scope="col" className="px-4 py-3">Momento</th>
                  <th scope="col" className="px-4 py-3">Tipo de cambio</th>
                  <th scope="col" className="px-4 py-3">{fmtUSD(BASE_USD)} equivalen a</th>
                  <th scope="col" className="px-4 py-3">Pérdida vs. lo pactado</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {MERMA.map((m) => {
                  const mxn = BASE_USD * m.rate;
                  const loss = mxn - BASE_USD * AGREED;
                  return (
                    <tr key={m.momento} className="border-t border-zinc-200 dark:border-zinc-800">
                      <th scope="row" className="px-4 py-3 font-sans font-medium">{m.momento}</th>
                      <td className="px-4 py-3">{m.rate.toFixed(2)}</td>
                      <td className="px-4 py-3">{fmtMXN(mxn)}</td>
                      <td className={`px-4 py-3 ${loss < 0 ? "text-red-700 dark:text-red-400" : ""}`}>{loss === 0 ? "—" : fmtMXN(loss)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-8 rounded-2xl bg-pm-ink p-8 text-pm-paper dark:bg-zinc-900">
            <p className="text-lg">Y no hablamos de mil dólares: hablamos de millones.</p>
            <p className="mt-2 text-3xl font-bold sm:text-4xl">
              Lo que eran <span className="text-pm-gold">$19 millones</span> se convierten en <span className="text-red-400">$17 millones</span>.
            </p>
            <p className="mt-2 text-sm text-pm-paper/70">USD 1,000,000 a 19.00 vs. 17.00 MXN/USD.</p>
          </div>
          <PrecisionNote>
            en la conversación se dijo «mil dólares = 190 mil»; esa cifra corresponde a {fmtUSD(10_000)} a 19.00. Para {fmtUSD(1_000)} son{" "}
            {fmtMXN(19_000)}.
          </PrecisionNote>
        </Section>

        {/* 2. Contadores */}
        <Section id="contadores" eyebrow="02 · La pregunta" title="La pregunta a los contadores" tone="muted">
          <Card className="text-center">
            <p className="text-balance text-2xl font-semibold sm:text-3xl">
              «Señores contadores: ¿cómo conservo mis mil dólares durante esos 30–60 días que me está llegando el dinero?»
            </p>
            <ul className="mt-8 flex flex-wrap justify-center gap-3" aria-label="Respuestas mencionadas">
              {ANSWERS.map((a) => (
                <li key={a} className="rounded-full border border-pm-deep/30 bg-pm-deep/5 px-4 py-2 text-sm font-medium dark:border-pm-accent/40 dark:bg-pm-accent/10">
                  {a}
                </li>
              ))}
            </ul>
          </Card>
        </Section>

        {/* 3. Alguien se come el riesgo */}
        <Section id="riesgo" eyebrow="03 · La mecánica" title="Alguien se come el riesgo… y se paga a sí mismo" tone="deep">
          <RiskLoopDiagram />
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-white/15 p-6">
              <p className="font-mono text-xs uppercase tracking-wider text-pm-gold">Ejemplo con el producto (petróleo)</p>
              <p className="mt-3 text-pm-paper/90">
                Si el producto que vende el cliente tiene expectativa al alza, se toma posición en el producto. Aunque la moneda caiga, la
                ganancia de la posición compensa: <em>«1,200 de un lado, 800 del otro; ya tenemos para pagar.»</em>
              </p>
            </div>
            <div className="flex items-center rounded-2xl bg-pm-gold p-6 text-pm-ink">
              <p className="text-2xl font-bold">«Es un hedge fund, pero enfocado directamente en forex.»</p>
            </div>
          </div>
          <aside className="mt-6 rounded-xl border-l-4 border-pm-gold bg-white/5 p-4 text-sm text-pm-paper/85">
            <strong>Nota de precisión: </strong>una cobertura protege aunque el pronóstico falle; una posición direccional basada en
            pronóstico solo protege si el pronóstico acierta. Un ETF inverso apalancado tiene erosión por rebalanceo diario y no replica
            exactamente la exposición a 60 días.
          </aside>
        </Section>

        {/* 4. Motor */}
        <Section id="motor" eyebrow="04 · Predicción" title="El motor de predicción">
          <ul className="mb-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {MODELS.map((m) => (
              <li key={m.name}>
                <Card className="h-full">
                  <p className="font-semibold">{m.name}</p>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{m.body}</p>
                </Card>
              </li>
            ))}
          </ul>
          <MarkovEngine />
        </Section>

        {/* 5. Producto */}
        <Section id="producto" eyebrow="05 · El producto" title="El seguro Pay Mex" tone="muted">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="space-y-5 text-lg">
              <p>
                Dentro del checkout de Pay Mex: el cliente dice «sí, lo compro» → aparece <strong>«Asegura que el precio no cambie»</strong> →
                elige plazo 30 / 60 / 90 días → paga una prima.
              </p>
              <p>«Nosotros te devolvemos el monto total, aunque el peso suba, baje o haya flujo.»</p>
              <p className="text-base text-zinc-600 dark:text-zinc-300">
                Aplica a <strong>exportadores</strong> (riesgo: el dólar baja y reciben menos pesos) e <strong>importadores</strong> (riesgo
                inverso: el dólar sube y su costo aumenta).
              </p>
              <p className="text-3xl font-bold text-pm-deep dark:text-pm-accent">¿Cuánto te pagarían tus usuarios por no volver a perder?</p>
            </div>
            <CheckoutFlow />
          </div>
        </Section>

        {/* 6. Simulador */}
        <Section id="simulador" eyebrow="06 · Simulador" title="Simula tu operación con FX Shield" intro="Monte Carlo en tu navegador: escenarios a vencimiento con percentiles 5 / 50 / 95.">
          <ShieldSimulator />
        </Section>

        {/* 7. Ciberseguridad */}
        <Section id="ciber" eyebrow="07 · Ciberseguridad" title="Blindar el dinero que se mueve" tone="muted">
          <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
            <Card>
              <p className="text-sm text-zinc-500">Contexto de la conversación</p>
              <p className="mt-2">
                Un cliente de Tamaulipas sufrió un ataque (puerta trasera y rescate en bitcoin) con un proveedor anterior. Hoy hay 3 personas
                enfocadas en ciberseguridad.
              </p>
              <div className="mt-3"><Tag kind="Estimado" label="Relato reportado" /></div>
            </Card>
            <ul className="grid gap-4 sm:grid-cols-3">
              {[
                ["Pruebas de penetración autorizadas", "Agentes que atacan solo la infraestructura propia, con permiso y alcance definido."],
                ["Parchar puertas traseras", "Detección y cierre de accesos no autorizados antes de que se exploten."],
                ["Respaldos sellados", "Copias inmutables y aisladas, para recuperar sin pagar rescates."],
              ].map(([t, b]) => (
                <li key={t}>
                  <Card className="h-full">
                    <p className="font-semibold">{t}</p>
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{b}</p>
                  </Card>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        {/* 8. Visión */}
        <Section id="vision" eyebrow="08 · Visión" title="La gallina de los huevos de oro">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              ["Pay Mex Insurance", "Nueva línea de negocio de protección cambiaria."],
              ["Blindaje internacional", "Blindar Pay Mex para amarrarlo internacionalmente con grandes jugadores."],
              ["Capital para cobertura", "Aprovechar la red de fondos e inversionistas para capitalizar la infraestructura de cobertura."],
              ["Fondo cuantitativo latino", "Ambición: ser el fondo cuantitativo de referencia en Latinoamérica."],
            ].map(([t, b]) => (
              <Card key={t}>
                <p className="font-semibold">{t}</p>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{b}</p>
              </Card>
            ))}
          </div>
          <Card className="mt-6">
            <p className="font-semibold">Mercado potencial · prospectos identificados</p>
            <p className="mt-2 text-zinc-600 dark:text-zinc-300">
              Bancos, aseguradoras y todos los importadores y exportadores de México: «ninguno se está protegiendo». Se mencionan solo como
              tipo de contraparte, sin logotipos ni nombres.
            </p>
            <div className="mt-3 flex flex-wrap gap-2"><Tag kind="Estimado" label="Prospectos sin verificar" /></div>
          </Card>
          <PrecisionNote>
            no se usa el nombre ni la marca de fondos reales; «fondo cuantitativo» es genérico. La aseguradora que levantó capital mencionada
            en la conversación debe verificarse antes de citarla.
          </PrecisionNote>
        </Section>

        {/* 9. Cierre */}
        <section id="cierre" aria-labelledby="cierre-title" className="bg-pm-deep px-4 py-20 text-pm-paper">
          <div className="mx-auto max-w-4xl">
            <h2 id="cierre-title" className="text-balance text-3xl font-bold sm:text-4xl">
              No es un problema fiscal. Es la volatilidad del peso, y es gigante.
            </h2>
            <p className="mt-4 text-xl text-pm-gold">¿Y si ese costo que hoy se comen, se los quitamos nosotros?</p>
            <div className="mt-10">
              <InterestForm cta="Quiero proteger mis operaciones" />
            </div>
          </div>
        </section>
      </main>
      <LegalFooter poweredBy={false}>
        <p className="text-zinc-400">
          FX Shield presenta la tesis original: Pay Mex garantiza el valor y se cubre con posiciones propias. Esto requeriría licencias de
          seguro y/o derivados; riesgo regulatorio alto.
        </p>
      </LegalFooter>
    </>
  );
}

function HeroGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 600 300" className="absolute -right-20 top-10 w-[700px] max-w-none opacity-25">
      <path d="M0 80 C 120 60, 200 140, 300 160 S 480 240, 600 260" fill="none" stroke="#C8A24A" strokeWidth="3" />
      <path d="M0 80 C 140 80, 260 80, 600 80" fill="none" stroke="#19C37D" strokeWidth="3" strokeDasharray="8 8" />
      <text x="470" y="70" fill="#19C37D" fontSize="18" fontFamily="monospace">19.00</text>
      <text x="520" y="250" fill="#C8A24A" fontSize="18" fontFamily="monospace">16.00</text>
    </svg>
  );
}
