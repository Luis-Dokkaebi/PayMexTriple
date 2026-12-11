export type Experience = "A" | "B" | "C";

export const EXPERIENCES: readonly { id: Experience; label: string; url: string }[] = [
  { id: "C", label: "Experiencia de cliente — C", url: "https://paymex-dynamic.vercel.app" },
  { id: "B", label: "Tesorería y cumplimiento — B", url: "https://paymex-risk-treasury.vercel.app" },
  { id: "A", label: "Motor cuantitativo — A", url: "https://paymex-fx-shield.vercel.app" },
];

/** Navegación entre los tres entornos. Son enlaces: no hay sesión, API ni backend compartidos entre sitios. */
export function ExperienceNav({ current }: { current: Experience }) {
  return (
    <nav aria-label="Entornos Pay Mex" className="flex flex-wrap gap-1.5">
      {EXPERIENCES.map((e) =>
        e.id === current ? (
          <span key={e.id} aria-current="page" className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#070B14]">{e.label}</span>
        ) : (
          <a key={e.id} href={e.url} className="rounded-full border border-white/20 px-3 py-1 text-xs text-zinc-300 hover:border-white/50 hover:text-white">{e.label}</a>
        ),
      )}
    </nav>
  );
}
