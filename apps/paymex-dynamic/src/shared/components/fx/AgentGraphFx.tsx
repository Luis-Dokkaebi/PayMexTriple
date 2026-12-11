"use client";

import { AGENTS, GROUP_NAMES, type AgentGroup, type AgentRun, type AgentStatus } from "../../lib/fxcenter/agents";

export const STATUS_COLOR: Record<AgentStatus, string> = {
  validado: "#34d399",
  "en proceso": "#a78bfa",
  advertencia: "#fbbf24",
  crítico: "#f87171",
};

const CX = 330;
const CY = 300;
const R = 225;
const NODE_R = 19;

function layout() {
  const ring = AGENTS.filter((x) => x.id !== "AG-00");
  const slots = ring.length + 6;
  const pos = new Map<string, { x: number; y: number }>([["AG-00", { x: CX, y: CY }]]);
  const groups: { group: AgentGroup; angle: number }[] = [];
  let slot = 0;
  for (const g of [1, 2, 3, 4, 5, 6] as AgentGroup[]) {
    const members = ring.filter((x) => x.group === g);
    const first = slot;
    for (const m of members) {
      const ang = (slot / slots) * Math.PI * 2 - Math.PI / 2;
      pos.set(m.id, { x: CX + R * Math.cos(ang), y: CY + R * Math.sin(ang) });
      slot += 1;
    }
    groups.push({ group: g, angle: (((first + slot - 1) / 2) / slots) * Math.PI * 2 - Math.PI / 2 });
    slot += 1;
  }
  return { pos, groups };
}

const { pos: POS, groups: GROUP_LABELS } = layout();

interface AgentGraphFxProps {
  runs: readonly AgentRun[];
  active: ReadonlySet<string>;
  selected: string | null;
  onSelect: (id: string) => void;
}

/** Grafo protagonista: nodos por grupo, conexiones de dependencia y encendido secuencial. En móvil se vuelve lista. */
export function AgentGraphFx({ runs, active, selected, onSelect }: AgentGraphFxProps) {
  const runOf = new Map(runs.map((r) => [r.id, r]));
  const color = (id: string) => (active.has(id) ? STATUS_COLOR[runOf.get(id)?.status ?? "en proceso"] : "#3f3f46");
  return (
    <>
      <svg viewBox="-240 -20 1140 640" className="hidden h-auto w-full md:block" role="group" aria-label="Grafo de 27 agentes supervisados">
        {AGENTS.flatMap((agent) =>
          agent.deps.map((d) => {
            const p = POS.get(d)!;
            const q = POS.get(agent.id)!;
            const on = active.has(d) && active.has(agent.id);
            const mx = (p.x + q.x) / 2 + (CX - (p.x + q.x) / 2) * 0.45;
            const my = (p.y + q.y) / 2 + (CY - (p.y + q.y) / 2) * 0.45;
            return <path key={`${d}-${agent.id}`} d={`M${p.x},${p.y} Q${mx},${my} ${q.x},${q.y}`} fill="none" stroke={on ? "#38bdf8" : "#27272a"} strokeOpacity={on ? 0.55 : 1} strokeWidth={on ? 1.3 : 1} className={on ? "anim-dash" : undefined} />;
          }),
        )}
        {GROUP_LABELS.map(({ group, angle }) => {
          const x = CX + (R + 52) * Math.cos(angle);
          const y = CY + (R + 52) * Math.sin(angle);
          return <text key={group} x={x} y={y} textAnchor={Math.abs(Math.cos(angle)) < 0.3 ? "middle" : Math.cos(angle) > 0 ? "start" : "end"} fontSize="11" fill="#a1a1aa">{`G${group} · ${GROUP_NAMES[group]}`}</text>;
        })}
        {AGENTS.map((agent) => {
          const p = POS.get(agent.id)!;
          const isSel = selected === agent.id;
          const run = runOf.get(agent.id);
          return (
            <g
              key={agent.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSel}
              aria-label={`${agent.id} ${agent.name}${active.has(agent.id) && run ? `, ${run.status}` : ", en espera"}`}
              onClick={() => onSelect(agent.id)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(agent.id))}
              className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-white"
            >
              <circle cx={p.x} cy={p.y} r={agent.id === "AG-00" ? NODE_R + 10 : NODE_R} fill="#0B1120" stroke={isSel ? "#ffffff" : color(agent.id)} strokeWidth={isSel ? 3 : 2} />
              {active.has(agent.id) && <circle cx={p.x} cy={p.y} r={agent.id === "AG-00" ? NODE_R + 14 : NODE_R + 4} fill="none" stroke={color(agent.id)} strokeOpacity="0.3" />}
              <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={agent.id === "AG-00" ? 12 : 10} fontWeight={700} fill="#e4e4e7" className="pointer-events-none font-mono">{agent.id.slice(3)}</text>
            </g>
          );
        })}
      </svg>
      <ul className="space-y-1 md:hidden" aria-label="Agentes">
        {AGENTS.map((agent) => (
          <li key={agent.id}>
            <button type="button" onClick={() => onSelect(agent.id)} aria-pressed={selected === agent.id} className="flex w-full items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-left text-sm">
              <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color(agent.id) }} />
              <span className="font-mono text-xs text-zinc-400">{agent.id}</span>
              <span className="flex-1">{agent.name}</span>
              <span className="text-xs text-zinc-400">{active.has(agent.id) ? runOf.get(agent.id)?.status : "en espera"}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function StatusLegend() {
  return (
    <ul className="flex flex-wrap gap-3 text-[11px] text-zinc-400" aria-label="Colores de estado">
      {(Object.keys(STATUS_COLOR) as AgentStatus[]).map((s) => (
        <li key={s} className="flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s] }} />{s}</li>
      ))}
      <li className="flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-zinc-600" />en espera</li>
    </ul>
  );
}
