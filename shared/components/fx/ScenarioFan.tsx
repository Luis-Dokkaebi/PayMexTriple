import { fanBands } from "../../lib/fxcenter/engine";

interface ScenarioFanProps {
  pair: string;
  unit: string;
  spot: number;
  vol: number;
  drift: number;
  budget?: number;
  horizon?: number;
}

const W = 720;
const H = 300;
const PAD = { l: 56, r: 16, t: 16, b: 34 };
const HISTORY_DAYS = 30;

/**
 * Gráfico central: a la izquierda el espacio del histórico observado (vacío: no hay fuente conectada y no se dibujan datos ficticios
 * como históricos), a la derecha las bandas del escenario del modelo. Ninguna banda es una cotización futura.
 */
export function ScenarioFan({ pair, unit, spot, vol, drift, budget, horizon = 90 }: ScenarioFanProps) {
  const days = Array.from({ length: horizon / 5 + 1 }, (_, i) => i * 5);
  const bands = fanBands(spot, vol, drift, days);
  const ys = [...bands.flatMap((b) => [b.p5, b.p95]), budget ?? spot];
  const lo = Math.min(...ys) * 0.995;
  const hi = Math.max(...ys) * 1.005;
  const x = (d: number) => PAD.l + ((d + HISTORY_DAYS) / (horizon + HISTORY_DAYS)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const area = (top: (b: (typeof bands)[number]) => number, bottom: (b: (typeof bands)[number]) => number) =>
    `M${bands.map((b) => `${x(b.days)},${y(top(b))}`).join(" L")} L${[...bands].reverse().map((b) => `${x(b.days)},${y(bottom(b))}`).join(" L")} Z`;
  const ticks = [lo, (lo + hi) / 2, hi];
  const marks = bands.filter((b) => b.days === 30 || b.days === 60 || b.days === 90);
  return (
    <figure className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-labelledby={`fan-${pair}`}>
        <title id={`fan-${pair}`}>{`${pair}: bandas del escenario del modelo a ${horizon} días desde ${spot.toFixed(4)} ${unit}. Histórico observado sin fuente conectada.`}</title>
        <defs>
          <pattern id={`hatch-${pair.replace("/", "")}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
          </pattern>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.08)" />
            <text x={PAD.l - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#a1a1aa" className="font-mono">{t.toFixed(3)}</text>
          </g>
        ))}
        <rect x={x(-HISTORY_DAYS)} y={PAD.t} width={x(0) - x(-HISTORY_DAYS)} height={H - PAD.t - PAD.b} fill={`url(#hatch-${pair.replace("/", "")})`} />
        <text x={(x(-HISTORY_DAYS) + x(0)) / 2} y={PAD.t + 18} textAnchor="middle" fontSize="10" fill="#a1a1aa">Histórico observado</text>
        <text x={(x(-HISTORY_DAYS) + x(0)) / 2} y={PAD.t + 32} textAnchor="middle" fontSize="10" fill="#71717a">sin fuente conectada</text>
        <path d={area((b) => b.p95, (b) => b.p5)} fill="rgba(56,189,248,0.15)" />
        <path d={area((b) => b.p75, (b) => b.p25)} fill="rgba(56,189,248,0.28)" />
        <polyline points={bands.map((b) => `${x(b.days)},${y(b.p50)}`).join(" ")} fill="none" stroke="#38bdf8" strokeDasharray="5 4" strokeWidth="1.5" />
        <line x1={x(-HISTORY_DAYS)} x2={W - PAD.r} y1={y(spot)} y2={y(spot)} stroke="#e4e4e7" strokeWidth="1.2" />
        <text x={W - PAD.r - 4} y={y(spot) - 4} textAnchor="end" fontSize="10" fill="#e4e4e7">Referencia {spot.toFixed(4)}</text>
        {budget !== undefined && (
          <>
            <line x1={x(-HISTORY_DAYS)} x2={W - PAD.r} y1={y(budget)} y2={y(budget)} stroke="#fbbf24" strokeDasharray="2 4" />
            <text x={x(-HISTORY_DAYS) + 4} y={y(budget) - 4} fontSize="10" fill="#fbbf24">Presupuesto {budget.toFixed(4)}</text>
          </>
        )}
        {marks.map((b) => (
          <g key={b.days}>
            <line x1={x(b.days)} x2={x(b.days)} y1={y(b.p95)} y2={y(b.p5)} stroke="#38bdf8" strokeOpacity="0.6" />
            <text x={x(b.days)} y={y(b.p95) - 4} textAnchor="middle" fontSize="9" fill="#fca5a5" className="font-mono">{b.p95.toFixed(3)}</text>
            <text x={x(b.days)} y={y(b.p5) + 11} textAnchor="middle" fontSize="9" fill="#86efac" className="font-mono">{b.p5.toFixed(3)}</text>
            <text x={x(b.days)} y={H - 12} textAnchor="middle" fontSize="10" fill="#a1a1aa">{b.days} d</text>
          </g>
        ))}
        <text x={x(0)} y={H - 12} textAnchor="middle" fontSize="10" fill="#a1a1aa">hoy</text>
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-400">
        <span><span aria-hidden className="mr-1 inline-block h-2 w-4 bg-white/10 align-middle" />Histórico observado (sin datos)</span>
        <span><span aria-hidden className="mr-1 inline-block h-2 w-4 bg-sky-400/30 align-middle" />Escenario del modelo: 25–75 % y 5–95 %</span>
        <span><span aria-hidden className="mr-1 inline-block h-0.5 w-4 bg-zinc-200 align-middle" />Tipo de referencia</span>
        <span>Unidad: {unit}. El escenario no es una cotización futura ni una predicción.</span>
      </figcaption>
    </figure>
  );
}
