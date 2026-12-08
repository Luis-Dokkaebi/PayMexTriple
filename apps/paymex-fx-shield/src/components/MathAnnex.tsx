import { HypothesisThesis } from "@/shared/components/HypothesisThesis";
import { Math, Theorem } from "@/shared/components/Math";

/** Anexo matemático cuantitativo del Link A (contenido de servidor, se muestra en modal). */
export function MathAnnex() {
  return (
    <div className="space-y-5">
      <HypothesisThesis
        status="Simulado"
        theorems="Teoremas A.1 – A.3, Rough Bergomi, HJB y Cramér-Lundberg"
        problem={{
          hypothesis:
            "Exportadores e importadores creen que su ganancia queda cerrada al emitir la factura; durante la ventana de cobro el tipo de cambio sigue un proceso de volatilidad rugosa con saltos de régimen que vuelve rentables operaciones en pérdidas no medidas, agravadas por riesgos operativos y cibernéticos.",
          thesis: "El enemigo no es vender caro o barato: es la erosión estocástica del valor en tránsito. Quien no modela memoria de volatilidad, régimen e integridad absorbe pérdidas estructurales como «costo natural».",
        }}
        solution={{
          hypothesis:
            "Si se estima el régimen (H, λ) y se coordina una cobertura sintética de tres patas en un grafo de agentes con validación criptográfica, la pata contraria compensa la caída cambiaria y acota el riesgo de cola.",
          thesis:
            "La protección en entornos caóticos exige control estocástico adaptativo (HJB + Rough Bergomi): ante un choque los agentes mutan sus conexiones (A3 → A4, A1 → A5), con riesgo base medido y reserva de solvencia explícita.",
        }}
      />
      <section className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
        <p className="font-semibold">Capa actuarial: equivalencia, riesgo base y ruina</p>
        <Math block tex={String.raw`P = \mathbb{E}[L] + \theta\,\mathbb{E}[L], \qquad \varepsilon_t = \Delta V^{\text{exp}}_t + \Delta V^{\text{cob}}_t`} />
        <Math block tex={String.raw`\psi(u) \le e^{-Ru}, \quad R = \frac{\theta}{(1+\theta)\mu}\ \text{(déficits exponenciales)}, \qquad \text{ETF}_{L}:\ -\tfrac12 L(L-1)\sigma^2 t`} />
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          La «Tarjeta del Uno» calcula ε, el arrastre del ETF inverso y la reserva u que mantiene la cota de ruina bajo 1 %. Es un laboratorio de
          cobertura sintética, no una póliza: una oferta real requeriría reservas reguladas (CNSF/CNBV).
        </p>
      </section>
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        <strong>Nota histórica.</strong> En los años 80 y 90, el trabajo cuantitativo de Jim Simons combinó modelos ocultos de Markov, el algoritmo de
        Baum-Welch y arbitraje estadístico. El USD/MXN actual muestra saltos, memoria larga y volatilidad rugosa que rompen los supuestos brownianos
        clásicos. Las formulaciones siguientes describen cómo el motor busca ir más allá de ese enfoque.
      </p>
      <section className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
        <p className="font-semibold">Hipergrafo dinámico de agentes</p>
        <Math tex={String.raw`G(t) = \big(V,\, E(t),\, \Phi_t\big), \qquad e_{ij}(t) \in E(t) \text{ se crea si } \Delta H_{ij}(t) > h^{*}`} block />
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Las aristas se crean y destruyen según el déficit de información semántica <Math tex={String.raw`\Delta H`} />. Ejemplo: ante un choque, A1 abre
          <Math tex={String.raw`\;e_{1,4}(t)`} /> y <Math tex={String.raw`e_{1,5}(t)`} /> sin esperar a A2.
        </p>
      </section>
      <Theorem
        id="Teorema A.1"
        title="Cobertura autofinanciable bajo volatilidad rugosa (Bergomi rugoso)"
        definition={<>Tipo de cambio <Math tex="S_t" />, commodity <Math tex="C_t" />, parámetro de Hurst <Math tex={String.raw`H \in (0, \tfrac12)`} />:</>}
        statement={String.raw`\begin{aligned} dS_t &= \mu_t S_t\,dt + \sqrt{V_t}\,S_t\,dW^S_t \\ V_t &= \xi_0(t)\exp\!\Big(\eta\sqrt{2H}\!\int_0^t (t-s)^{H-\frac12}\,dW^V_s - \tfrac12\eta^2 t^{2H}\Big) \\ &\inf_{\pi\in\mathcal{A}} \mathbb{E}^{\mathbb{P}}\Big[\big((X^\pi_T - K S_0)^-\big)^2 + \lambda\!\int_0^T\!\|\pi_t\|^2 dt\Big] \le \epsilon \end{aligned}`}
        application="A4 resuelve la ecuación HJB asociada para repartir la cobertura entre el commodity y la posición inversa en FX."
        precision="la cota ε depende de que la volatilidad y la correlación del modelo sean correctas. Si el commodity deja de moverse con el peso (riesgo de base), el error de cobertura crece: el simulador lo muestra con el control «Correlación que se cumple». Solo la permuta/forward protege sin depender del pronóstico."
      />
      <Theorem
        id="Teorema A.2"
        title="Detección temprana de regímenes (filtro de Wonham)"
        statement={String.raw`d\hat p^{\,i}_t = \sum_{j=1}^{M} Q_{ji}(t)\,\hat p^{\,j}_t\,dt + \hat p^{\,i}_t\big(h_i(Y_t) - \bar h_t\big)^{\!\top}\Sigma^{-1}\big(dY_t - \bar h_t\,dt\big), \quad \bar h_t = \sum_k \hat p^{\,k}_t h_k(Y_t)`}
        application={<>Si el exponente de Lyapunov local supera <Math tex={String.raw`\lambda_c`} />, A3 fuerza la transición a «Caótico» y abre una arista hacia A4 para re-cubrir.</>}
        precision="detectar antes un cambio de régimen reduce, pero no elimina, la pérdida: el filtro reacciona con datos ya observados."
      />
      <Theorem
        id="Teorema A.3"
        title="Juego diferencial de ciberdefensa (ecuación de Isaacs)"
        statement={String.raw`\min_{u_D\in\mathcal{U}_D}\;\max_{u_A\in\mathcal{U}_A}\;\Big\{\mathcal{L}^{u_D,u_A}V^*(x) + L(x,u_D,u_A)\Big\} = 0`}
        application="A5 rota la superficie de ataque y verifica invariantes sobre respaldos inmutables; en el centro de ciberdefensa el sellado SHA-256 es real."
        precision="el modelo de juego describe una estrategia de diseño; no es una garantía de seguridad ni elimina el riesgo de un ataque."
      />
    </div>
  );
}
