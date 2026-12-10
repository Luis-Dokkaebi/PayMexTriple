import { AGENTS, GROUP_NAMES, type AgentRun } from "../../lib/fxcenter/agents";
import { STATUS_COLOR } from "./AgentGraphFx";

/** Ficha de un agente: misión, entradas, método, salida, métricas, evidencia, confianza, versión, última ejecución y límites. */
export function AgentDetail({ id, run, ran }: { id: string; run: AgentRun | undefined; ran: boolean }) {
  const spec = AGENTS.find((x) => x.id === id);
  if (!spec) return null;
  const pct = run ? Math.round(run.confidence * 100) : 0;
  return (
    <article aria-live="polite" className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-zinc-200">
      <header>
        <p className="font-mono text-xs text-zinc-400">{spec.id} · G{spec.group} {GROUP_NAMES[spec.group]}</p>
        <h3 className="text-lg font-semibold text-white">{spec.name}</h3>
        <p className="mt-1 text-zinc-300">{spec.mission}</p>
      </header>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
        <div><dt className="text-zinc-500">Entradas</dt><dd>{spec.inputs.join(" · ")}</dd></div>
        <div><dt className="text-zinc-500">Salidas</dt><dd>{spec.outputs.join(" · ")}</dd></div>
        <div><dt className="text-zinc-500">Depende de</dt><dd className="font-mono">{spec.deps.join(", ") || "—"}</dd></div>
        <div><dt className="text-zinc-500">Versión del modelo</dt><dd className="font-mono">{spec.version}</dd></div>
      </dl>
      {ran && run ? (
        <div className="space-y-2 rounded-xl bg-black/30 p-3 text-xs">
          <p className="flex items-center gap-2">
            <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[run.status] }} />
            <span className="font-semibold">{run.status}</span>
            <span className="ml-auto font-mono text-zinc-500">{new Date(run.lastRun).toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City" })}</span>
          </p>
          <p><span className="text-zinc-500">Métrica:</span> {run.metric}</p>
          <p><span className="text-zinc-500">Evidencia:</span> {run.evidence}</p>
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Confianza</span>
            <span className="h-1.5 flex-1 rounded-full bg-white/10" role="meter" aria-label="Confianza" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <span className="block h-1.5 rounded-full bg-sky-400" style={{ width: `${pct}%` }} />
            </span>
            <span className="font-mono">{pct} %</span>
          </div>
        </div>
      ) : (
        <p className="rounded-xl bg-black/30 p-3 text-xs text-zinc-400">En espera: ejecuta el análisis para ver su salida.</p>
      )}
      <p className="text-xs text-zinc-400"><span className="text-zinc-500">Límite:</span> {spec.limits}</p>
      <p className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-zinc-400">Permisos: no ejecuta · no aprueba · no mueve fondos</p>
    </article>
  );
}
