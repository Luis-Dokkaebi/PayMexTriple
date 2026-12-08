import { Math, Theorem } from "@/shared/components/Math";

const MODELS = [
  ["Transporte óptimo", "Orquestador B", "Asignar demanda a proveedores minimizando costo puesto + tiempo + riesgo."],
  ["Punto fijo semántico", "Orquestador raíz", "Refinar la intención hasta que deje de cambiar; el presupuesto de recursión garantiza que se detiene."],
  ["HMM (3 regímenes)", "Pay Mex Risk", "Estado del tipo de cambio: estable / volátil / extremo."],
  ["GARCH(1,1)", "Pay Mex Risk", "Volatilidad condicional para los plazos de 30/60/90 días."],
  ["CVaR", "Pay Mex Risk", "Pérdida promedio en el peor 5 % de escenarios."],
  ["Evolución con sandbox", "Todos", "propose → evaluate → promote | rollback; cada versión es reversible."],
] as const;

/** Anexo científico de Kiilonova: formulaciones de trabajo, no resultados demostrados en producción. */
export function KiilonovaAnnex() {
  return (
    <div className="space-y-5 text-sm">
      <p className="text-zinc-600 dark:text-zinc-300">
        Tres capas matemáticas sostienen el software dinámico: <strong>a quién comprar</strong> (transporte óptimo), <strong>cuándo dejar de pensar</strong>{" "}
        (punto fijo semántico) y <strong>cuánto puede costar el dinero</strong> (HMM, GARCH y CVaR).
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px]">
          <thead className="text-left text-xs uppercase text-zinc-500">
            <tr><th scope="col" className="py-1">Modelo</th><th scope="col">Dónde vive</th><th scope="col">Para qué</th></tr>
          </thead>
          <tbody>
            {MODELS.map(([m, w, u]) => (
              <tr key={m} className="border-t border-zinc-200 dark:border-zinc-800"><td className="py-1.5 font-mono">{m}</td><td>{w}</td><td>{u}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-2">
        <p className="font-semibold">Régimen y volatilidad</p>
        <Math block tex={String.raw`P(z_t = j \mid z_{t-1} = i) = A_{ij}, \qquad \sigma_t^2 = \omega + \alpha\,\varepsilon_{t-1}^2 + \beta\,\sigma_{t-1}^2`} />
        <Math block tex={String.raw`\mathrm{CVaR}_{0.95}(L) = \mathbb{E}\big[L \mid L \ge \mathrm{VaR}_{0.95}(L)\big]`} />
      </div>
      <Theorem
        id="Teorema C.1"
        title="Asignación óptima de abastecimiento (Kantorovich)"
        definition={<>Demanda <Math tex={String.raw`\mu = (\mu_i)`} />, capacidad de proveedores <Math tex={String.raw`\nu = (\nu_j)`} /> y costo <Math tex={String.raw`c_{ij}`} /> = costo puesto + penalización por días + riesgo.</>}
        statement={String.raw`\gamma^* \in \arg\min_{\gamma \in \Pi(\mu,\nu)} \sum_{i,j} c_{ij}\,\gamma_{ij} \quad \text{existe si } \textstyle\sum_i \mu_i \le \sum_j \nu_j`}
        application="El Orquestador B ordena a China, Turquía, Brasil y México por costo puesto y fecha de llegada; la poda navideña equivale a fijar c_ij = ∞ para quien no llega."
        precision="con conjunto factible finito y no vacío el mínimo existe (programa lineal acotado). Los MOQ vuelven el problema entero-mixto; la demo usa cuatro proveedores y elige el mejor margen."
      />
      <Theorem
        id="Teorema C.2"
        title="Convergencia del punto fijo semántico (Banach)"
        definition={<>Operador de refinamiento <Math tex={String.raw`T`} /> sobre el espacio de intenciones <Math tex={String.raw`(\mathcal{S}, d)`} />, completo.</>}
        statement={String.raw`d(Ts, Ts') \le q\, d(s,s'),\ q<1 \;\Rightarrow\; \exists!\, s^*:\ Ts^* = s^*,\quad d(s_k, s^*) \le \tfrac{q^k}{1-q}\, d(s_1, s_0)`}
        application="Cada subagente refina la intención («botas» → «bota alta de piel sintética, temporada nov–feb») hasta que el cambio es menor que ε."
        precision="que los agentes de lenguaje sean una contracción es una hipótesis de diseño, no un hecho probado. Por eso el sistema impone un presupuesto de profundidad, nodos y costo que detiene la recursión aunque no converja."
      />
      <Theorem
        id="Teorema C.3"
        title="Margen neto inmune al tipo de cambio"
        definition={<>Precio sin IVA <Math tex={String.raw`P`} />, costo puesto unitario <Math tex={String.raw`c_u`} />, pago de <Math tex={String.raw`Q`} /> USD a plazo <Math tex={String.raw`T`} /> cubierto con forward <Math tex={String.raw`F`} />.</>}
        statement={String.raw`m_{\text{neto}} = \frac{P - c_u - (F - S_0)\,Q/n}{P}, \qquad \frac{\partial m_{\text{neto}}}{\partial S_T} = 0`}
        application="La arista B → Risk suma el costo del forward a 60 días al costo unitario: el margen neto del paso 3 ya no depende de dónde termine el dólar."
        precision="la inmunidad es solo cambiaria y supone que la contraparte cumple. Demanda, retrasos y calidad siguen siendo riesgos."
      />
    </div>
  );
}
