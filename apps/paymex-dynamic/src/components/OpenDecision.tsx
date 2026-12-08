"use client";

import { useState } from "react";
import { Tag } from "@/shared/components/Tag";

const MODES = {
  distribuye: {
    label: "Pay Mex vende y distribuye la mercancía",
    ingresos: ["Margen de distribución por unidad vendida", "Operación de importaciones", "Pay Mex Risk sobre pagos a proveedores"],
    capital: "Alto: inventario, anticipos a proveedores, fletes y almacenaje antes de cobrar.",
    riesgos: ["Inventario sin rotación", "Crédito a compradores", "Logística y mermas", "Tipo de cambio en cada compra"],
    vc: "Negocio de comercio con mayor ingreso bruto, márgenes más bajos y necesidad de deuda de capital de trabajo.",
  },
  plataforma: {
    label: "Pay Mex es plataforma de sourcing que conecta",
    ingresos: ["Fee por operación de sourcing cerrada", "Inteligencia comercial", "Cobro por ahorro logístico demostrado", "Pay Mex Risk por exposición gestionada"],
    capital: "Bajo: no toma inventario; el capital va a producto, datos y agentes.",
    riesgos: ["Desintermediación (cliente y proveedor se saltan a Pay Mex)", "Calidad del proveedor recomendado", "Adopción y recurrencia"],
    vc: "Software de márgenes altos con ingresos por resultado; escalabilidad depende de volumen transaccional.",
  },
} as const;

type Mode = keyof typeof MODES;

export function OpenDecision() {
  const [mode, setMode] = useState<Mode>("plataforma");
  const m = MODES[mode];
  return (
    <div>
      <div role="radiogroup" aria-label="Modelo de operación" className="inline-flex flex-wrap rounded-xl border border-zinc-300 p-1 dark:border-zinc-700">
        {(Object.keys(MODES) as Mode[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)} className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === k ? "bg-pm-deep text-white dark:bg-pm-accent dark:text-pm-ink" : ""}`}>
            {MODES[k].label}
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-live="polite">
        <Box title="Fuentes de ingreso"><ul className="space-y-1">{m.ingresos.map((x) => <li key={x}>· {x}</li>)}</ul></Box>
        <Box title="Capital de trabajo requerido"><p>{m.capital}</p></Box>
        <Box title="Riesgos"><ul className="space-y-1">{m.riesgos.map((x) => <li key={x}>· {x}</li>)}</ul></Box>
        <Box title="Lo que verá el VC"><p>{m.vc}</p></Box>
      </div>
      <div className="mt-3"><Tag kind="Estimado" label="Pregunta abierta · por resolver" /></div>
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 text-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="mb-2 font-semibold">{title}</p>
      {children}
    </div>
  );
}
