"use client";

import type { ReactNode } from "react";

/** Piezas visuales compartidas por las demos de Inciso dentro del teléfono (tema oscuro). */

export function PhoneCard({ children, tone = "neutral", className = "" }: { children: ReactNode; tone?: "neutral" | "good" | "bad" | "warn"; className?: string }) {
  const tones = {
    neutral: "border-white/10 bg-white/[0.04]",
    good: "border-emerald-400/40 bg-emerald-400/[0.08]",
    bad: "border-red-400/40 bg-red-400/[0.08]",
    warn: "border-amber-400/40 bg-amber-400/[0.08]",
  } as const;
  return <div className={`rounded-2xl border p-4 ${tones[tone]} ${className}`}>{children}</div>;
}

export function PhoneSlider({ id, label, value, min, max, step, display, onChange }: { id: string; label: string; value: number; min: number; max: number; step: number; display: string; onChange: (v: number) => void }) {
  return (
    <label htmlFor={id} className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-zinc-300">{label}</span>
        <span className="font-semibold tabular-nums text-white">{display}</span>
      </span>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 h-6 w-full accent-sky-400" />
    </label>
  );
}

export function PhoneSegmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="text-sm text-zinc-300">{label}</legend>
      <div className="mt-2 grid gap-1 rounded-2xl bg-white/[0.06] p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`min-h-10 rounded-xl px-2 text-[13px] font-semibold transition-colors ${o.value === value ? "bg-white text-[#070B14]" : "text-zinc-300 hover:bg-white/10"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function PhoneStat({ label, value, tone = "text-white", hint, compact = false }: { label: string; value: string; tone?: string; hint?: string; compact?: boolean }) {
  return (
    <div>
      <p className="text-xs text-zinc-400">{label}</p>
      <p className={`mt-0.5 font-bold tabular-nums ${compact ? "text-[15px] leading-snug" : "text-xl"} ${tone}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

/** Barra horizontal proporcional (0–1). */
export function PhoneBar({ label, value, ratio, color }: { label: string; value: string; ratio: number; color: string }) {
  const w = `${Math.max(2, Math.min(100, ratio * 100)).toFixed(1)}%`;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-zinc-300">{label}</span>
        <span className="font-semibold tabular-nums text-zinc-100">{value}</span>
      </div>
      <div className="mt-1 h-2.5 rounded-full bg-white/[0.08]">
        <div className="h-full rounded-full" style={{ width: w, background: color }} />
      </div>
    </div>
  );
}

export function DataTag({ children }: { children: ReactNode }) {
  return <span className="rounded-md border border-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">{children}</span>;
}
