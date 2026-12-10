import type { ReactNode } from "react";

/**
 * Teléfono grande dentro de la vista de escritorio. En pantallas pequeñas el marco desaparece y el contenido
 * se muestra como la app móvil real, sin duplicarlo.
 */
export function PhoneFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure aria-label={title} className="lg:mx-auto lg:w-full lg:max-w-[420px]">
      <div className="lg:rounded-[3rem] lg:border-[10px] lg:border-zinc-800 lg:bg-zinc-900 lg:p-2 lg:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] lg:ring-1 lg:ring-white/10">
        <div className="relative overflow-hidden rounded-2xl bg-[#0B1120] text-zinc-100 lg:h-[780px] lg:rounded-[2.3rem]">
          <div aria-hidden className="hidden items-center justify-between px-7 pt-3 font-mono text-[11px] text-zinc-400 lg:flex">
            <span>09:00</span>
            <span className="h-6 w-24 rounded-full bg-black" />
            <span>5G</span>
          </div>
          <div className="h-full overflow-y-auto px-4 pb-6 pt-3 lg:pb-10">{children}</div>
        </div>
      </div>
      <figcaption className="mt-2 hidden text-center text-xs text-zinc-500 lg:block">{title}</figcaption>
    </figure>
  );
}
