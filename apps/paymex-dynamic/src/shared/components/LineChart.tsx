/** Gráfica de líneas SVG propia (sin dependencias), responsiva y con descripción accesible. */

export interface ChartSeries {
  label: string;
  color: string;
  points: { x: number; y: number }[];
  dashed?: boolean;
}

export interface ChartBand {
  label: string;
  color: string;
  lower: { x: number; y: number }[];
  upper: { x: number; y: number }[];
}

interface LineChartProps {
  title: string;
  description: string;
  series: ChartSeries[];
  bands?: ChartBand[];
  xFormat: (x: number) => string;
  yFormat: (y: number) => string;
  xLabel?: string;
  markerX?: { x: number; label: string };
  height?: number;
}

const W = 640;
const PAD = { top: 16, right: 16, bottom: 36, left: 84 };

function niceTicks(min: number, max: number, count = 5): number[] {
  if (min === max) return [min];
  const step = (max - min) / (count - 1);
  return Array.from({ length: count }, (_, i) => min + step * i);
}

export function LineChart({ title, description, series, bands = [], xFormat, yFormat, xLabel, markerX, height = 300 }: LineChartProps) {
  const all = [...series.flatMap((s) => s.points), ...bands.flatMap((b) => [...b.lower, ...b.upper])];
  if (all.length === 0) return null;
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yPad = (Math.max(...ys) - Math.min(...ys)) * 0.08 || 1;
  const yMin = Math.min(...ys) - yPad;
  const yMax = Math.max(...ys) + yPad;
  const innerW = W - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const sx = (x: number) => PAD.left + ((x - xMin) / (xMax - xMin || 1)) * innerW;
  const sy = (y: number) => PAD.top + (1 - (y - yMin) / (yMax - yMin)) * innerH;
  const path = (pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");

  return (
    <figure className="w-full">
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-labelledby="chart-t chart-d" className="h-auto w-full text-zinc-500">
        <title id="chart-t">{title}</title>
        <desc id="chart-d">{description}</desc>
        {niceTicks(yMin, yMax).map((t) => (
          <g key={`y${t}`}>
            <line x1={PAD.left} x2={W - PAD.right} y1={sy(t)} y2={sy(t)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={PAD.left - 8} y={sy(t)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="currentColor" className="font-mono">
              {yFormat(t)}
            </text>
          </g>
        ))}
        {niceTicks(xMin, xMax).map((t) => (
          <text key={`x${t}`} x={sx(t)} y={height - PAD.bottom + 18} textAnchor="middle" fontSize={11} fill="currentColor" className="font-mono">
            {xFormat(t)}
          </text>
        ))}
        {xLabel && (
          <text x={PAD.left + innerW / 2} y={height - 4} textAnchor="middle" fontSize={11} fill="currentColor">
            {xLabel}
          </text>
        )}
        {bands.map((b) => (
          <path
            key={b.label}
            d={`${path(b.upper)} ${b.lower
              .slice()
              .reverse()
              .map((p) => `L${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`)
              .join(" ")} Z`}
            fill={b.color}
            fillOpacity={0.18}
          />
        ))}
        {markerX && (
          <g>
            <line x1={sx(markerX.x)} x2={sx(markerX.x)} y1={PAD.top} y2={PAD.top + innerH} stroke="currentColor" strokeDasharray="4 4" />
            <text x={sx(markerX.x) + 4} y={PAD.top + 10} fontSize={11} fill="currentColor">
              {markerX.label}
            </text>
          </g>
        )}
        {series.map((s) => (
          <path key={s.label} d={path(s.points)} fill="none" stroke={s.color} strokeWidth={2.5} strokeDasharray={s.dashed ? "6 5" : undefined} />
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-600 dark:text-zinc-300">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-block h-0.5 w-5" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
        {bands.map((b) => (
          <span key={b.label} className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-block h-3 w-5 rounded-sm" style={{ background: b.color, opacity: 0.3 }} />
            {b.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
