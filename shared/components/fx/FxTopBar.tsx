import { AS_OF_LABEL, DEMO_MARKET, SIM_LABEL } from "../../lib/fxcenter/case";
import { crossRate } from "../../lib/fxcenter/engine";
import { ExperienceNav, type Experience } from "./ExperienceNav";

interface FxTopBarProps {
  module: string;
  current: Experience;
  profile: string;
  permissions: string;
}

/** Barra superior del Centro de Riesgo Cambiario: entorno, mercados, frescura del dato y perfil. */
export function FxTopBar({ module, current, profile, permissions }: FxTopBarProps) {
  const pairs = [
    ["USD/MXN", DEMO_MARKET.usdMxn.toFixed(4)],
    ["CNY/MXN", crossRate(DEMO_MARKET.usdMxn, DEMO_MARKET.usdCny).toFixed(4)],
    ["USD/CNY", DEMO_MARKET.usdCny.toFixed(4)],
  ];
  return (
    <div className="border-b border-white/10 bg-[#070B14] text-zinc-100">
      <div className="mx-auto flex max-w-[1800px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 text-xs lg:px-8">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-400 font-mono text-[11px] font-bold text-[#070B14]">PM</span>
          Pay Mex <span className="font-normal text-zinc-400">· {module}</span>
        </p>
        <fieldset className="flex items-center gap-1 rounded-full border border-white/15 p-0.5">
          <legend className="sr-only">Entorno de datos</legend>
          <label className="cursor-default rounded-full bg-sky-400/20 px-2.5 py-1 font-semibold text-sky-200">
            <input type="radio" name={`env-${current}`} defaultChecked className="sr-only" /> Simulación
          </label>
          <label className="cursor-not-allowed rounded-full px-2.5 py-1 text-zinc-500" title="Sin conexión real a datos de mercado">
            <input type="radio" name={`env-${current}`} disabled className="sr-only" /> Datos conectados
          </label>
        </fieldset>
        <ul className="flex flex-wrap gap-3 font-mono" aria-label="Mercados (supuestos de simulación)">
          {pairs.map(([p, v]) => (
            <li key={p}><span className="text-zinc-400">{p}</span> {v}</li>
          ))}
        </ul>
        <p className="flex items-center gap-1.5 text-zinc-300">
          <span aria-hidden className="h-2 w-2 rounded-full bg-amber-400" />
          Sin fuente conectada · supuestos al {AS_OF_LABEL}
        </p>
        <p className="text-zinc-300"><span className="text-zinc-500">Perfil:</span> {profile} · {permissions}</p>
        <p className="rounded-md border border-emerald-400/40 px-2 py-1 text-emerald-200">Análisis de riesgo; no ejecuta operaciones por sí solo</p>
      </div>
      <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3 px-4 pb-3 lg:px-8">
        <p role="note" className="rounded-md bg-amber-400 px-2 py-0.5 font-mono text-[11px] font-bold tracking-wide text-[#070B14]">{SIM_LABEL}</p>
        <ExperienceNav current={current} />
      </div>
    </div>
  );
}
