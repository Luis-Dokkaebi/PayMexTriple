"use client";

import { useId } from "react";
import { GLOSSARY, type GlossaryKey } from "../../lib/fxcenter/glossary";

/** Término con definición accesible: aparece al pasar el cursor o al enfocar con teclado. */
export function Term({ k, children }: { k: GlossaryKey; children: React.ReactNode }) {
  const id = `term-${k}-${useId()}`;
  return (
    <span className="group relative inline-flex items-center">
      <button type="button" aria-describedby={id} className="cursor-help underline decoration-dotted underline-offset-2 focus-visible:outline-2 focus-visible:outline-sky-400">
        {children}
      </button>
      <span role="tooltip" id={id} className="pointer-events-none absolute bottom-full left-0 z-30 mb-2 hidden w-64 rounded-lg border border-white/15 bg-zinc-950 p-2 text-left text-xs font-normal normal-case leading-snug tracking-normal text-zinc-200 shadow-xl group-hover:block group-focus-within:block">
        {GLOSSARY[k]}
      </span>
    </span>
  );
}
