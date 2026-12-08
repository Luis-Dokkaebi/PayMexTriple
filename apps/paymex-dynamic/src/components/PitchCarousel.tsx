"use client";

import { useState } from "react";

const NUMBER_FIELDS = ["Capital solicitado", "Capital invertido a la fecha", "CAPEX", "OPEX mensual", "Hito verificable 1", "Hito verificable 2"];

function Slide4() {
  const [values, setValues] = useState<Record<string, string>>({});
  return (
    <div>
      <p className="text-lg">Campos editables, vacíos por diseño: nunca cifras inventadas.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {NUMBER_FIELDS.map((f) => (
          <label key={f} className="block text-sm">
            {f}
            <input
              value={values[f] ?? ""}
              maxLength={60}
              onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))}
              placeholder="Por completar"
              className="mt-1 w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 outline-none placeholder:text-pm-paper/40 focus:ring-2 focus:ring-pm-accent"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

const SLIDES = [
  { n: "01", title: "El problema", body: <p className="text-2xl">Vender internacionalmente sigue siendo demasiado complicado.</p> },
  { n: "02", title: "La solución", body: <p className="text-2xl">Dinos qué quieres vender; Pay Mex encuentra cómo abastecerlo.</p> },
  {
    n: "03",
    title: "Modelo de negocio",
    body: (
      <div>
        <p className="text-2xl">Ganamos cuando hacemos más eficiente el comercio.</p>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {["Margen de distribución", "Sourcing", "Operación de importaciones", "Inteligencia comercial", "Cobro por resultado", "Pay Mex Risk como línea adicional"].map((x) => (
            <li key={x} className="rounded-lg bg-white/10 px-3 py-2">{x}</li>
          ))}
        </ul>
      </div>
    ),
  },
  { n: "04", title: "Números y ejecución", body: <Slide4 /> },
  { n: "05", title: "Equipo y ventaja", body: <p className="text-2xl">Pay Mex comercializa, Kiilonova orquesta.</p> },
];

export function PitchCarousel() {
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  return (
    <div className="rounded-3xl bg-pm-deep p-6 text-pm-paper sm:p-10" role="region" aria-roledescription="carrusel" aria-label="Pitch en 5 diapositivas">
      <div className="flex items-center justify-between">
        <p className="font-mono text-pm-gold">{s.n} / 05</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setI((x) => (x + SLIDES.length - 1) % SLIDES.length)} className="rounded-full border border-white/30 px-3 py-1" aria-label="Diapositiva anterior">‹</button>
          <button type="button" onClick={() => setI((x) => (x + 1) % SLIDES.length)} className="rounded-full border border-white/30 px-3 py-1" aria-label="Diapositiva siguiente">›</button>
        </div>
      </div>
      <div aria-live="polite" className="mt-6 min-h-56">
        <h3 className="text-3xl font-bold">{s.title}</h3>
        <div className="mt-4">{s.body}</div>
      </div>
      <div className="mt-6 flex justify-center gap-2">
        {SLIDES.map((x, idx) => (
          <button key={x.n} type="button" onClick={() => setI(idx)} aria-label={`Ir a diapositiva ${x.n}`} aria-current={idx === i} className={`h-2 rounded-full ${idx === i ? "w-6 bg-pm-accent" : "w-2 bg-white/40"}`} />
        ))}
      </div>
    </div>
  );
}
