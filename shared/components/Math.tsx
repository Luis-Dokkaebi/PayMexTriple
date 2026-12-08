import katex from "katex";
import type { ReactNode } from "react";

/** Fórmula LaTeX renderizada con KaTeX (funciona en servidor y cliente). */
export function Math({ tex, block = false }: { tex: string; block?: boolean }) {
  const html = katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
  return block ? (
    <div className="my-3 overflow-x-auto py-1" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  );
}

interface TheoremProps {
  id: string;
  title: string;
  definition?: ReactNode;
  statement: string;
  application: ReactNode;
  precision?: ReactNode;
}

/** Tarjeta de formulación matemática. Se presenta como hipótesis de trabajo, no como resultado validado. */
export function Theorem({ id, title, definition, statement, application, precision }: TheoremProps) {
  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs uppercase tracking-wider text-pm-deep dark:text-pm-accent">{id}</p>
        <span className="rounded-full border border-violet-500 px-2 py-0.5 font-mono text-[11px] uppercase text-violet-700 dark:text-violet-300">
          Formulación · hipótesis de trabajo
        </span>
      </div>
      <h4 className="mt-1 text-lg font-semibold">{title}</h4>
      {definition && <div className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{definition}</div>}
      <Math tex={statement} block />
      <p className="text-sm"><strong>Aplicación operativa: </strong>{application}</p>
      {precision && (
        <p className="mt-3 rounded-lg border-l-4 border-pm-gold bg-amber-50/60 p-3 text-xs text-zinc-700 dark:bg-amber-950/20 dark:text-zinc-300">
          <strong>Nota de precisión: </strong>{precision}
        </p>
      )}
    </article>
  );
}
