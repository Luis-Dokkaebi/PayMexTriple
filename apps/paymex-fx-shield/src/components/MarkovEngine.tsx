"use client";

import { useEffect, useMemo, useState } from "react";
import { markovStep, mulberry32, simulateFan, stationaryDistribution } from "@/shared/lib/fx";
import { LineChart } from "@/shared/components/LineChart";
import { estimateHurst, fbmPath, lyapunovLogistic } from "@/lib/quant";
import { Tag } from "@/shared/components/Tag";

const STATES = ["Estable", "Volátil", "Caótico"] as const;
/** Matriz de transición demostrativa (filas = estado actual). */
const MATRIX = [
  [0.86, 0.12, 0.02],
  [0.35, 0.55, 0.1],
  [0.15, 0.45, 0.4],
] as const;
const STATE_VOL = [0.08, 0.14, 0.26];
const POS = [
  { x: 110, y: 150 },
  { x: 320, y: 60 },
  { x: 530, y: 150 },
];
const TICK_MS = 1400;
/** Parámetros de juguete por régimen: H de la volatilidad rugosa y r del mapa logístico. */
const REGIME_H = [0.2, 0.12, 0.06];
const REGIME_R = [2.8, 3.5, 3.9];
const LYAPUNOV_CRITICAL = 0;

export function MarkovEngine() {
  const [state, setState] = useState(0);
  const [running, setRunning] = useState(true);
  const stationary = useMemo(() => stationaryDistribution(MATRIX.map((r) => [...r])), []);
  const next = markovStep(STATES.map((_, i) => (i === state ? 1 : 0)), MATRIX.map((r) => [...r]));

  useEffect(() => {
    if (!running) return;
    const rng = mulberry32(Date.now() % 100000);
    const id = setInterval(() => {
      setState((s) => {
        const r = rng();
        let acc = 0;
        for (let j = 0; j < MATRIX[s].length; j += 1) {
          acc += MATRIX[s][j];
          if (r < acc) return j;
        }
        return s;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [running]);

  const diagnostics = useMemo(
    () => REGIME_H.map((h, i) => ({ hTrue: h, hEst: estimateHurst(fbmPath(h, 160, 7 + i)), lambda: lyapunovLogistic(REGIME_R[i]) })),
    [],
  );
  const diag = diagnostics[state];
  const fans = useMemo(
    () => [30, 60, 90].map((d) => simulateFan({ spot: 19, vol: STATE_VOL[state], days: d, steps: 6, paths: 800, seed: 11 + d })),
    [state],
  );
  const fan90 = fans[2];

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <svg viewBox="0 0 640 230" role="img" aria-labelledby="mk-t" className="h-auto w-full">
          <title id="mk-t">{`Diagrama de estados de Markov. Estado actual: ${STATES[state]}.`}</title>
          {MATRIX.map((row, i) =>
            row.map((p, j) =>
              i === j ? null : (
                <line
                  key={`${i}-${j}`}
                  x1={POS[i].x}
                  y1={POS[i].y}
                  x2={POS[j].x}
                  y2={POS[j].y}
                  stroke={i === state ? "#19C37D" : "currentColor"}
                  strokeOpacity={i === state ? 0.9 : 0.15}
                  strokeWidth={1 + p * 8}
                  className={i === state ? "anim-dash" : ""}
                />
              ),
            ),
          )}
          {STATES.map((name, i) => (
            <g key={name}>
              <circle
                cx={POS[i].x}
                cy={POS[i].y}
                r={44}
                fill={i === state ? "#0B3D2E" : "transparent"}
                stroke={i === 2 ? "#ef4444" : i === 1 ? "#C8A24A" : "#19C37D"}
                strokeWidth={3}
                className={i === state ? "anim-pulse" : ""}
              />
              <text x={POS[i].x} y={POS[i].y - 4} textAnchor="middle" fontSize={15} fontWeight={600} fill={i === state ? "#F7F7F5" : "currentColor"}>
                {name}
              </text>
              <text x={POS[i].x} y={POS[i].y + 16} textAnchor="middle" fontSize={11} fill={i === state ? "#F7F7F5" : "currentColor"} className="font-mono">
                σ {Math.round(STATE_VOL[i] * 100)} %
              </text>
            </g>
          ))}
        </svg>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="mb-2 text-left text-xs text-zinc-500">Probabilidad de transición desde «{STATES[state]}» y distribución de largo plazo</caption>
            <thead className="text-left text-xs uppercase text-zinc-500">
              <tr>
                <th scope="col" className="py-1">Hacia</th>
                <th scope="col" className="py-1">Siguiente paso</th>
                <th scope="col" className="py-1">Largo plazo</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {STATES.map((n, j) => (
                <tr key={n} className="border-t border-zinc-200 dark:border-zinc-800">
                  <th scope="row" className="py-1 text-left font-sans font-medium">{n}</th>
                  <td className="py-1">{(next[j] * 100).toFixed(0)} %</td>
                  <td className="py-1">{(stationary[j] * 100).toFixed(1)} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-800">
            <dt className="text-zinc-500">Régimen</dt>
            <dd className="font-mono text-sm font-semibold">{STATES[state]}</dd>
          </div>
          <div className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-800">
            <dt className="text-zinc-500">Hurst H estimado</dt>
            <dd className="font-mono text-sm font-semibold">{diag.hEst.toFixed(3)}</dd>
            <dd className="text-[10px] text-zinc-500">modelo H = {diag.hTrue}</dd>
            <dd className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-300">{hurstText(diag.hEst)}</dd>
          </div>
          <div className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-800">
            <dt className="text-zinc-500">Lyapunov λ_max</dt>
            <dd className={`font-mono text-sm font-semibold ${diag.lambda > LYAPUNOV_CRITICAL ? "text-amber-500" : ""}`}>{diag.lambda.toFixed(3)}</dd>
            <dd className="text-[10px] text-zinc-500">{diag.lambda > LYAPUNOV_CRITICAL ? "> λ_c: alerta" : "≤ λ_c: estable"}</dd>
            <dd className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-300">{lyapunovText(diag.lambda)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[11px] text-zinc-500">H se estima por variograma sobre una trayectoria fraccional simulada; λ es exacto para un mapa logístico de juguete. No son estimaciones del USD/MXN real.</p>
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="rounded-full border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {running ? "Pausar animación" : "Reanudar animación"}
          </button>
          <Tag kind="Demostrativo" />
        </div>
      </div>
      <div className="min-w-0">
        <LineChart
          title="Abanico de trayectorias USD/MXN a 90 días"
          description={`Percentiles 5, 50 y 95 bajo el régimen ${STATES[state]}.`}
          bands={[{ label: `Rango p5–p95 · régimen ${STATES[state]}`, color: state === 2 ? "#ef4444" : state === 1 ? "#C8A24A" : "#19C37D", lower: fan90.map((f) => ({ x: f.day, y: f.p5 })), upper: fan90.map((f) => ({ x: f.day, y: f.p95 })) }]}
          series={[{ label: "Mediana", color: "#0B3D2E", points: fan90.map((f) => ({ x: f.day, y: f.p50 })) }]}
          xFormat={(x) => `${Math.round(x)} d`}
          yFormat={(y) => y.toFixed(2)}
          xLabel="Días"
        />
        <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
          {fans.map((f) => {
            const last = f[f.length - 1];
            return (
              <li key={last.day} className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-800">
                <span className="block font-semibold">{last.day} días</span>
                <span className="font-mono">{last.p5.toFixed(2)} – {last.p95.toFixed(2)}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Traducción a lenguaje natural del exponente de Hurst. */
function hurstText(h: number): string {
  if (h < 0.5) return "Mercado rugoso y nervioso: la cobertura tradicional subestima el golpe.";
  if (h > 0.5) return "Mercado con tendencia persistente: los movimientos se refuerzan.";
  return "Mercado sin memoria: paseo aleatorio clásico.";
}

/** Traducción a lenguaje natural del exponente de Lyapunov. */
function lyapunovText(lambda: number): string {
  return lambda > LYAPUNOV_CRITICAL
    ? "Pequeños choques se amplifican: el pronóstico pierde validez rápido."
    : "Los choques se disipan: el régimen es predecible a corto plazo.";
}
