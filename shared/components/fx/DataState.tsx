"use client";

import type { ReactNode } from "react";
import { AS_OF_LABEL } from "../../lib/fxcenter/case";

export type DataState = "simulacion" | "cargando" | "sin_datos" | "error" | "vencido";

export const DATA_STATE_LABEL: Record<DataState, string> = {
  simulacion: "Simulación",
  cargando: "Cargando",
  sin_datos: "Sin datos",
  error: "Error",
  vencido: "Dato vencido",
};

/** Selector para revisar en la demo cómo se ve cada estado de datos. */
export function DataStatePicker({ value, onChange }: { value: DataState; onChange: (s: DataState) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-zinc-400">
      Vista de estado
      <select value={value} onChange={(e) => onChange(e.target.value as DataState)} className="rounded-md border border-white/20 bg-[#0B1120] px-2 py-1 text-zinc-100">
        {(Object.keys(DATA_STATE_LABEL) as DataState[]).map((s) => (
          <option key={s} value={s}>{DATA_STATE_LABEL[s]}</option>
        ))}
      </select>
    </label>
  );
}

/** Muestra el contenido solo cuando hay datos utilizables; nunca deja una cifra vieja sin advertencia. */
export function DataGate({ state, children }: { state: DataState; children: ReactNode }) {
  if (state === "cargando") {
    return (
      <div role="status" aria-label="Cargando datos" className="space-y-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-white/5" />)}
        <p className="text-xs text-zinc-400">Calculando escenarios…</p>
      </div>
    );
  }
  if (state === "sin_datos") {
    return (
      <div className="rounded-xl border border-dashed border-white/20 p-6 text-center text-sm text-zinc-300">
        <p className="font-semibold">Aún no hay operación registrada</p>
        <p className="mt-1 text-zinc-400">Registra moneda, importe y fecha para ver tu exposición.</p>
      </div>
    );
  }
  if (state === "error") {
    return (
      <div role="alert" className="rounded-xl border border-red-400/60 bg-red-950/40 p-6 text-sm text-red-100">
        <p className="font-semibold">No pudimos calcular la exposición</p>
        <p className="mt-1">AG-03 bloqueó el cálculo: falta la fecha de vencimiento o la moneda es inconsistente. No se muestran cifras parciales.</p>
      </div>
    );
  }
  return (
    <>
      {state === "vencido" && (
        <p role="alert" className="mb-3 rounded-lg border border-amber-400/60 bg-amber-950/40 px-3 py-2 text-xs text-amber-100">
          Dato vencido: los supuestos son del {AS_OF_LABEL} y superan la antigüedad permitida. Las cifras se muestran solo como referencia.
        </p>
      )}
      <div className={state === "vencido" ? "opacity-60" : undefined}>{children}</div>
    </>
  );
}
