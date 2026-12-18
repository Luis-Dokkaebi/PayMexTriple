import { SiteHeader } from "@/shared/components/SiteHeader";
import { StartHere } from "@/shared/components/onboarding/StartHere";
import { IncisoPhoneDemo } from "@/components/IncisoPhoneDemo";
import { Card, Section } from "@/shared/components/Section";
import { LegalFooter } from "@/shared/components/LegalFooter";
import { Tag } from "@/shared/components/Tag";
import { InterestForm } from "@/shared/components/InterestForm";
import { DynamicDemo } from "@/components/DynamicDemo";
import { PitchCarousel } from "@/components/PitchCarousel";
import { KiilonovaAnnex } from "@/components/KiilonovaAnnex";
import { ModalButton } from "@/shared/components/ModalButton";
import { OpenDecision } from "@/components/OpenDecision";
import { FeynmanButton } from "@/shared/components/ExecHeader";
import { MaturityLadder } from "@/shared/components/MaturityLadder";
import { RiskCalculator } from "@/components/RiskCalculator";
import { OrquestacionN4 } from "@/shared/components/OrquestacionN4";
import { DualidadN4 } from "@/shared/components/DualidadN4";
import { VentureN4 } from "@/shared/components/VentureN4";

const NAV = [
  { href: "#demo", label: "Demo" },
  { href: "#mi-riesgo", label: "Mi riesgo" },
  { href: "#saas", label: "Del SaaS" },
  { href: "#principios", label: "Principios" },
  { href: "#decision", label: "Decisión" },
];

const SAAS = [
  ["Módulos fijos, menús, pantallas predefinidas", "La interfaz se genera según la intención del usuario («quiero vender botas»)"],
  ["Features que lanza el proveedor cada trimestre", "Flujos que se reescriben y mejoran solos a partir de resultados medidos"],
  ["Un mismo producto para todos", "Un sistema distinto por cliente, compuesto en tiempo real"],
  ["Integraciones manuales", "Agentes que entienden semánticamente facturas, catálogos, contratos y APIs"],
  ["Licencia por usuario/asiento", "Cobro por resultado (operación cerrada, ahorro logrado, riesgo cubierto)"],
];

const DEFINITIONS = [
  ["Semántico", "Cada agente trabaja sobre una ontología de comercio exterior (producto, fracción arancelaria, proveedor, incoterm, moneda, vencimiento, riesgo). Entiende significado, no solo texto.", ["producto", "fracción arancelaria", "proveedor", "incoterm", "moneda", "vencimiento", "riesgo"]],
  ["Autorrecursivo", "Un orquestador descompone una intención en subtareas y despliega subagentes, que a su vez pueden desplegar sub-subagentes hasta llegar a tareas atómicas; luego los resultados suben y se integran.", []],
  ["Autoevolutivo", "Cada flujo tiene versiones. El sistema propone una variante (nuevo subagente, prompt, fuente o modelo), la prueba en sandbox contra un set de evaluación y solo la promueve si mejora las métricas y pasa los controles. Todo queda versionado y es reversible.", []],
] as const;

const PRINCIPLES = [
  ["Evoluciona el «cómo», nunca el «qué se permite».", "Los agentes pueden reescribir sus flujos, pero los límites (permisos, montos, contrapartes autorizadas, cumplimiento) viven en una capa de gobernanza que no pueden modificar."],
  ["Dinero = humano en el circuito.", "Ningún agente contrata coberturas, paga a proveedores ni mueve fondos sin aprobación humana explícita y ejecución por entidad autorizada."],
  ["Evolución medida, no mágica.", "Cada versión muestra métrica antes/después, set de evaluación, quién aprobó la promoción y botón de reversión."],
  ["Evidencia en cada respuesta.", "Toda tendencia, proveedor o cotización enlaza su fuente (video, autor, fecha, documento) y su etiqueta Verificado/Estimado/Demostrativo."],
  ["Interruptor de emergencia y auditoría total.", "Cada acción de agente queda registrada; existe un kill switch por flujo y global."],
  ["La recursión tiene presupuesto.", "Profundidad máxima, tiempo y costo por intención; si se excede, el sistema pregunta al usuario en lugar de seguir."],
  ["El valor se cobra por resultado.", "Sin asientos ni licencias: fee por operación de sourcing cerrada, por ahorro logístico demostrado y por exposición cambiaria gestionada."],
];

const ANNEX = [
  ["Cadenas de Markov y HMM", "Regímenes del tipo de cambio (estable / volátil / extremo) y probabilidades de transición."],
  ["GARCH", "Volatilidad condicional para escenarios de 30/60/90 días."],
  ["Monte Carlo", "Distribución de tipos de cambio al vencimiento y costo puesto con incertidumbre."],
  ["VaR / Expected Shortfall", "Pérdida potencial de la exposición sin cubrir."],
  ["Optimización estocástica", "Proporción óptima de cobertura y mezcla de proveedores bajo incertidumbre."],
  ["Modelos bayesianos", "Actualizar la señal de tendencia y la confiabilidad de proveedores con evidencia nueva."],
  ["Evolución con sandbox y evals", "propose → evaluate → promote | rollback; FlowVersion { id, parent, changes[], evalScore, approvedBy, promotedAt }."],
];

const NOT_PROMISED = ["Fondo de cobertura propio", "Seguro universal", "Trading de alta frecuencia (HFT)", "Rentabilidad garantizada", "Certeza de que un producto será éxito"];

export default function Home() {
  return (
    <>
      <SiteHeader
        product="Dynamic"
        nav={NAV}
        badge="Powered by Kiilonova"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FeynmanButton title="¿Cómo funciona Pay Mex? (Modo Feynman)">
              <FeynmanC />
            </FeynmanButton>
            <ModalButton label="Modo Inversionista (Pitch 5 Slides)" title="Modo Inversionista · Pitch en 5 diapositivas" wide className="rounded-full border border-kiilo px-3 py-1.5 text-xs font-semibold text-kiilo hover:bg-kiilo/10 sm:text-sm dark:text-kiilo-light">
              <PitchCarousel />
            </ModalButton>
          </div>
        }
      />
      <main id="contenido">
        <VentureN4 venture="13C" />
        <OrquestacionN4 sitio="Pay Mex Triple · Dynamic" modulo="Agentes recursivos y autoevolución" />
        <DualidadN4 sitio="Pay Mex Triple · Dynamic" modulo="Agentes recursivos y autoevolución" />
        <StartHere experience="C" incisoDemo={<IncisoPhoneDemo />} />
        <DynamicDemo />
        <RiskCalculator />

        <Section id="saas" eyebrow="01" title="Del SaaS al software vivo" tone="muted">
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full min-w-[640px] text-left">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-950">
                <tr>
                  <th scope="col" className="px-4 py-3">SaaS tradicional</th>
                  <th scope="col" className="px-4 py-3 text-pm-deep dark:text-pm-accent">Software dinámico Pay Mex</th>
                </tr>
              </thead>
              <tbody>
                {SAAS.map(([a, b]) => (
                  <tr key={a} className="border-t border-zinc-200 dark:border-zinc-800">
                    <td className="px-4 py-3 text-zinc-500 line-through decoration-zinc-400/60">{a}</td>
                    <td className="px-4 py-3 font-medium">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="piensa" eyebrow="02" title="Cómo piensa el sistema">
          <div className="grid gap-6 lg:grid-cols-3">
            {DEFINITIONS.map(([t, b, chips]) => (
              <Card key={t}>
                <p className="text-xl font-semibold">{t}</p>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{b}</p>
                {chips.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1">
                    {chips.map((c) => <li key={c} className="rounded-full bg-kiilo/10 px-2 py-0.5 text-xs text-kiilo dark:text-kiilo-light">{c}</li>)}
                  </ul>
                )}
                {t === "Autorrecursivo" && <RecursionGlyph />}
              </Card>
            ))}
          </div>
        </Section>

        <Section id="orquestadores" eyebrow="03" title="Los dos orquestadores que conectan todo" tone="muted">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <p className="font-mono text-xs text-zinc-500">ORQUESTADOR A</p>
              <p className="text-xl font-semibold">Market Intelligence</p>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">Subagentes sociales y de mercado → oportunidad documentada con evidencia.</p>
            </Card>
            <Card>
              <p className="font-mono text-xs text-zinc-500">ORQUESTADOR B</p>
              <p className="text-xl font-semibold">Global Sourcing</p>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">Subagentes de proveedores y logística → cotización y costo puesto en destino.</p>
            </Card>
          </div>
          <p className="mt-6 text-xl font-semibold italic">
            «No sirve un producto viral si no podemos abastecerlo competitivamente; tampoco un proveedor barato sin demanda.»
          </p>
        </Section>

        <Section id="risk" eyebrow="04" title="Pay Mex Risk" intro="Conoce cuánto puedes perder, cuánto cuesta protegerte y qué institución puede asumir ese riesgo.">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {["Riesgo cambiario", "Retrasos de 30/60/90 días", "Forwards y opciones", "Contraparte e incumplimiento", "Liquidez y garantías", "Escenarios y conciliación"].map((x) => (
              <li key={x} className="rounded-xl border border-zinc-200 p-4 font-medium dark:border-zinc-800">{x}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-300">Pay Mex no asume el riesgo con capital propio al inicio: orquesta y conecta con contrapartes autorizadas.</p>
        </Section>

        <Section id="principios" eyebrow="05" title="Principios del sistema vivo" tone="deep">
          <ol className="grid gap-4 md:grid-cols-2">
            {PRINCIPLES.map(([t, b], i) => (
              <li key={t} className="rounded-2xl border border-white/15 p-5">
                <p className="font-mono text-pm-gold">{String(i + 1).padStart(2, "0")}</p>
                <p className="mt-1 text-lg font-semibold">{t}</p>
                <p className="mt-1 text-sm text-pm-paper/80">{b}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="kiilonova" eyebrow="06" title="Powered by Kiilonova">
          <p className="max-w-3xl text-lg">
            Arquitectura de agentes semánticos que interpreta información, despliega subagentes especializados, valida resultados y supervisa procesos.
          </p>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {["Refinería en Texas", "Constructora en Tamaulipas", "Integridad de datos en SAP"].map((c) => (
              <li key={c}>
                <Card className="h-full border-kiilo/40">
                  <p className="font-semibold">{c}</p>
                  <p className="mt-3 text-xs font-medium text-amber-800 dark:text-amber-300">Relación reportada — evidencia contractual o de piloto pendiente</p>
                </Card>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="anexo" eyebrow="07" title="Anexo técnico">
          <details className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <summary className="cursor-pointer font-semibold">Ver modelos (fuera del centro del pitch)</summary>
            <dl className="mt-4 grid gap-3 md:grid-cols-2">
              {ANNEX.map(([t, b]) => (
                <div key={t} className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
                  <dt className="font-mono text-sm font-semibold">{t}</dt>
                  <dd className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{b}</dd>
                </div>
              ))}
            </dl>
          </details>
        </Section>

        <Section id="no" eyebrow="08" title="Lo que NO prometemos" tone="muted">
          <ul className="flex flex-wrap gap-3">
            {NOT_PROMISED.map((x) => (
              <li key={x} className="rounded-full border border-red-300 px-4 py-2 text-sm line-through decoration-red-500 dark:border-red-800">{x}</li>
            ))}
          </ul>
          <p className="mt-6 text-xl font-semibold">«Nuestro valor es identificar señales, comparar alternativas y reducir errores de decisión.»</p>
        </Section>

        <Section id="decision" eyebrow="09" title="Decisión abierta">
          <OpenDecision />
        </Section>

        <section aria-labelledby="cta-title" className="bg-pm-deep px-4 py-20 text-pm-paper">
          <div className="mx-auto max-w-4xl">
            <h2 id="cta-title" className="text-3xl font-bold">¿Quieres probar Pay Mex con una operación real?</h2>
            <p className="mt-2 text-pm-paper/80">Un producto, un proveedor, una fecha de pago y su exposición cambiaria.</p>
            <div className="mt-8"><InterestForm cta="Quiero un piloto" /></div>
          </div>
        </section>
        <MaturityLadder current="C" />
      </main>
      <LegalFooter>
        <p className="text-zinc-400">
          Todo el demo usa datos semilla <Tag kind="Demostrativo" />. Las tendencias, proveedores, precios y aranceles son ilustrativos y deben
          verificarse antes de cualquier decisión.
        </p>
        <ModalButton label="Anexo Científico Kiilonova" title="Anexo Científico Kiilonova" wide className="mt-2 text-sm text-kiilo-light underline hover:text-white">
          <KiilonovaAnnex />
        </ModalButton>
      </LegalFooter>
    </>
  );
}

function FeynmanC() {
  return (
    <>
      <p>
        Imagina que quieres abrir un puesto de botas para Navidad. Necesitas saber tres cosas: qué botas quiere la gente, quién te las vende más
        baratas y a tiempo, y cuánto te van a costar de verdad cuando lleguen.
      </p>
      <p>
        Pay Mex es como un equipo de ayudantes que se pasan notas. Uno mira qué se está poniendo de moda. Otro busca proveedores en varios países
        y tacha a los que no llegarían antes del 15 de diciembre. Otro suma flete, aranceles y el riesgo de que el dólar suba mientras esperas.
      </p>
      <p>
        Si algo cambia (un barco se retrasa, el dólar se mueve), los ayudantes reordenan sus notas solos, revisan que las reglas se sigan
        cumpliendo y te lo explican. Pero ningún ayudante paga nada: una persona aprueba antes de que se mueva el dinero.
      </p>
    </>
  );
}

function RecursionGlyph() {
  return (
    <svg viewBox="0 0 220 90" className="mt-4 h-auto w-full" aria-hidden>
      <circle cx="20" cy="45" r="8" fill="#0B3D2E" />
      {[20, 70].map((y, i) => (
        <g key={y}>
          <path d={`M28 45 C50 45 50 ${y} 72 ${y}`} fill="none" stroke="currentColor" strokeOpacity=".4" className="anim-dash" />
          <circle cx="80" cy={y} r="7" fill="#6B4EFF" />
          {[-10, 10].map((d) => (
            <g key={d}>
              <path d={`M87 ${y} C110 ${y} 110 ${y + d} 132 ${y + d}`} fill="none" stroke="currentColor" strokeOpacity=".4" className="anim-dash" />
              <circle cx="138" cy={y + d} r="5" fill="#C8A24A" style={{ animationDelay: `${i * 200}ms` }} className="anim-pulse" />
              <path d={`M143 ${y + d} L 200 ${y + d}`} stroke="#19C37D" strokeOpacity=".5" strokeDasharray="2 4" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
