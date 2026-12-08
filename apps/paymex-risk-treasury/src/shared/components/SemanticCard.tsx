export interface SemanticState {
  signal: string;
  hypothesis: string;
  action: string;
  evidence: string;
  /** Confianza de 0 a 1. */
  confidence: number;
}

/** Estado semántico compartido en una arista: qué evidencia no estructurada la abrió y con qué confianza. */
export function SemanticCard({ state, title = "Estado semántico de la arista" }: { state: SemanticState; title?: string }) {
  const pct = Math.round(state.confidence * 100);
  return (
    <div className="rounded-xl border border-violet-400/60 bg-violet-50/60 p-3 text-xs text-zinc-800 dark:bg-violet-950/30 dark:text-zinc-100">
      <p className="font-semibold">{title}</p>
      <ol className="mt-2 grid gap-1 sm:grid-cols-3">
        <li><span className="block font-mono text-[10px] uppercase text-zinc-500">1 · Señal detectada</span>{state.signal}</li>
        <li><span className="block font-mono text-[10px] uppercase text-zinc-500">2 · Hipótesis activada</span>{state.hypothesis}</li>
        <li><span className="block font-mono text-[10px] uppercase text-zinc-500">3 · Acción verificada</span>{state.action}</li>
      </ol>
      <p className="mt-2"><span className="font-semibold">Evidencia:</span> {state.evidence}</p>
      <div className="mt-1 flex items-center gap-2">
        <span>Confianza</span>
        <span className="h-1.5 flex-1 rounded-full bg-zinc-200 dark:bg-zinc-800" role="meter" aria-label="Confianza" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <span className="block h-1.5 rounded-full bg-violet-500" style={{ width: `${pct}%` }} />
        </span>
        <span className="font-mono">{pct} %</span>
      </div>
    </div>
  );
}
