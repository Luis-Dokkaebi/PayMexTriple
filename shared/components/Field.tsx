"use client";

import type { ReactNode } from "react";

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
  hint?: ReactNode;
}

export function NumberField({ id, label, value, onChange, step = 1, min, max, suffix, hint }: NumberFieldProps) {
  return (
    <label htmlFor={id} className="block">
      <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200">{label}</span>
      <div className="mt-1 flex items-center rounded-lg border border-zinc-300 bg-white focus-within:ring-2 focus-within:ring-pm-accent dark:border-zinc-700 dark:bg-zinc-950">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : ""}
          step={step}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
          className="w-full rounded-lg bg-transparent px-3 py-2 font-mono text-sm outline-none"
        />
        {suffix && <span className="pr-3 font-mono text-xs text-zinc-500">{suffix}</span>}
      </div>
      {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

interface SegmentedProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}

export function Segmented<T extends string | number>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-zinc-700 dark:text-zinc-200">{label}</legend>
      <div className="mt-1 inline-flex flex-wrap rounded-lg border border-zinc-300 p-0.5 dark:border-zinc-700">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 text-sm ${
              o.value === value
                ? "bg-pm-deep text-white dark:bg-pm-accent dark:text-pm-ink"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
