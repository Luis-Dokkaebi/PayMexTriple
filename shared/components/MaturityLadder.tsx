const STEPS = [
  { id: "C", name: "Experiencia de cliente — C", url: "https://paymex-dynamic.vercel.app", role: "Abre la junta: vende el negocio completo en 60 segundos." },
  { id: "B", name: "Tesorería y cumplimiento — B", url: "https://paymex-risk-treasury.vercel.app", role: "Cierra al CFO y al área legal y financiera: CVaR, contrapartes y cumplimiento." },
  { id: "A", name: "Motor cuantitativo — A", url: "https://paymex-fx-shield.vercel.app", role: "Cierra al socio técnico o quant: volatilidad rugosa, control óptimo y ciberdefensa." },
] as const;

/** Escalera de madurez que conecta los tres sitios. */
export function MaturityLadder({ current }: { current: "A" | "B" | "C" }) {
  return (
    <nav aria-label="Escalera de madurez Pay Mex" className="mx-auto max-w-6xl px-4 py-10">
      <p className="mb-3 font-mono text-xs uppercase tracking-wide text-zinc-500">Escalera de madurez · tres links, una historia</p>
      <ol className="grid gap-3 md:grid-cols-3">
        {STEPS.map((s, i) => {
          const here = s.id === current;
          return (
            <li key={s.id}>
              <a
                href={here ? "#contenido" : s.url}
                aria-current={here ? "page" : undefined}
                className={`block h-full rounded-2xl border p-4 transition hover:-translate-y-0.5 ${here ? "border-2 border-pm-accent bg-pm-accent/10" : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800"}`}
              >
                <span className="font-mono text-xs text-zinc-500">Paso {i + 1} · Link {s.id}{here ? " · estás aquí" : ""}</span>
                <span className="mt-1 block font-semibold">{s.name}</span>
                <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-300">{s.role}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
