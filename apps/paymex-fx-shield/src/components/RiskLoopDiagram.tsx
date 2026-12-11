/** Diagrama de 3 pasos con flecha de regreso («carta de reversa»). */
const STEPS = [
  { n: "1", title: "Vendes hoy a 19.00", body: "El cliente cierra en dólares y cobrará en 60 días." },
  { n: "2", title: "Los modelos ven 17.00", body: "El pronóstico indica que el dólar va a la baja." },
  { n: "3", title: "Pay Mex abre un short USD/MXN", body: "La posición gana cuando el dólar baja y compensa la merma al cobrar." },
];

export function RiskLoopDiagram() {
  return (
    <div>
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.n} className="anim-fade-up relative rounded-2xl border border-white/15 bg-white/5 p-5" style={{ animationDelay: `${i * 120}ms` }}>
            <span className="font-mono text-3xl font-bold text-pm-gold">{s.n}</span>
            <p className="mt-2 font-semibold">{s.title}</p>
            <p className="mt-1 text-sm text-pm-paper/80">{s.body}</p>
            {i < STEPS.length - 1 && (
              <span aria-hidden className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-2xl text-pm-accent md:block">›</span>
            )}
          </li>
        ))}
      </ol>
      <svg viewBox="0 0 900 90" className="mt-2 hidden h-auto w-full md:block" role="img" aria-labelledby="loop-t">
        <title id="loop-t">Flecha de regreso: la ganancia de la posición vuelve al cliente al momento del cobro</title>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#19C37D" />
          </marker>
        </defs>
        <path d="M750 10 C 750 80, 150 80, 150 12" fill="none" stroke="#19C37D" strokeWidth="3" className="anim-dash" markerEnd="url(#arrow)" />
        <text x="450" y="84" textAnchor="middle" fill="#C8A24A" fontSize="15" fontWeight="600">
          «Aquí la posición de cobertura compensa 1,100; la pérdida queda acotada.»
        </text>
      </svg>
      <p className="mt-4 text-center text-pm-accent md:hidden">↺ La ganancia de la posición regresa al cliente al cobrar.</p>
    </div>
  );
}
