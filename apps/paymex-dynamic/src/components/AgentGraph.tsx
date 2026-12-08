"use client";

import { useMemo } from "react";
import type { AgentSpec } from "@/lib/agents/engine";

interface LaidOutNode {
  id: string;
  label: string;
  kind: AgentSpec["kind"];
  depth: number;
  x: number;
  y: number;
  parent: string | null;
}

const COL_W = 236;
const ROW_H = 34;
const PAD = 16;
const NODE_W = 216;

/** Calcula posiciones fijas del árbol completo (los nodos aparecen sin saltar). */
function layout(root: AgentSpec): { nodes: LaidOutNode[]; height: number } {
  const nodes: LaidOutNode[] = [];
  let leaf = 0;
  function walk(spec: AgentSpec, depth: number, parent: string | null): number {
    const kids = spec.children ?? [];
    const ys = kids.map((k) => walk(k, depth + 1, spec.id));
    const y = ys.length ? (ys[0] + ys[ys.length - 1]) / 2 : PAD + ROW_H * leaf++ + ROW_H / 2;
    nodes.push({ id: spec.id, label: spec.label, kind: spec.kind, depth, x: PAD + depth * COL_W, y, parent });
    return y;
  }
  walk(root, 0, null);
  return { nodes, height: PAD * 2 + leaf * ROW_H };
}

const KIND_COLOR: Record<AgentSpec["kind"], string> = { orchestrator: "#0B3D2E", agent: "#6B4EFF", task: "#C8A24A" };

interface AgentGraphProps {
  tree: AgentSpec;
  spawned: ReadonlySet<string>;
  done: ReadonlySet<string>;
  haltedAt?: string | null;
  /** Nodos podados por la autoevolución (proveedores que no llegan a tiempo). */
  pruned?: ReadonlySet<string>;
}

export function AgentGraph({ tree, spawned, done, haltedAt, pruned }: AgentGraphProps) {
  const { nodes, height } = useMemo(() => layout(tree), [tree]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const width = PAD * 2 + (Math.max(...nodes.map((n) => n.depth)) + 1) * COL_W;
  const visible = nodes.filter((n) => spawned.has(n.id));

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[720px]" role="img" aria-labelledby="graph-t graph-d">
        <title id="graph-t">Grafo de agentes en vivo</title>
        <desc id="graph-d">{`${spawned.size} agentes desplegados, ${done.size} terminados.`}</desc>
        {visible.map((n) => {
          const p = n.parent ? byId.get(n.parent) : null;
          if (!p) return null;
          return (
            <path
              key={`e-${n.id}`}
              d={`M${p.x + NODE_W},${p.y} C${p.x + NODE_W + 14},${p.y} ${n.x - 14},${n.y} ${n.x},${n.y}`}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.35}
              className={done.has(n.id) ? "" : "anim-dash"}
            />
          );
        })}
        {visible.map((n) => {
          const cut = pruned?.has(n.id) ?? false;
          const finished = done.has(n.id) && !cut;
          const halted = haltedAt === n.id || cut;
          return (
            <g key={n.id} className="anim-fade-up" opacity={cut ? 0.6 : 1}>
              <title>{n.label}</title>
              <rect
                x={n.x}
                y={n.y - 12}
                width={NODE_W}
                height={24}
                rx={12}
                fill={finished ? KIND_COLOR[n.kind] : "transparent"}
                stroke={halted ? "#ef4444" : KIND_COLOR[n.kind]}
                strokeWidth={1.6}
                className={finished ? "" : "anim-pulse"}
              />
              <text x={n.x + 10} y={n.y + 4} fontSize={10.5} fill={finished ? "#fff" : "currentColor"}>
                {cut ? `${n.label} · podado` : n.label.length > 36 ? `${n.label.slice(0, 35)}…` : n.label}
              </text>
              {finished && (
                <text x={n.x + NODE_W - 16} y={n.y + 4} fontSize={11} fill="#19C37D" fontWeight={700}>
                  ✓
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-500">
        <li><span className="mr-1 inline-block h-2 w-2 rounded-full bg-pm-deep dark:bg-pm-accent" />Orquestador</li>
        <li><span className="mr-1 inline-block h-2 w-2 rounded-full bg-kiilo" />Subagente</li>
        <li><span className="mr-1 inline-block h-2 w-2 rounded-full bg-pm-gold" />Tarea atómica</li>
        <li>✓ terminado · contorno pulsante = trabajando</li>
        <li><span className="mr-1 inline-block h-2 w-2 rounded-full border border-red-500" />podado por autoevolución</li>
      </ul>
    </div>
  );
}
