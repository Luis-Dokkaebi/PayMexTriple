export type TagKind =
  | "Verificado"
  | "Estimado"
  | "Demostrativo"
  | "Próximamente"
  | "Concepto"
  | "Dato verificado"
  | "Escenario simulado"
  | "Modelo Kiilonova";

const STYLES: Record<TagKind, string> = {
  Verificado: "border-emerald-600 text-emerald-800 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/50",
  Estimado: "border-amber-600 text-amber-800 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/50",
  Demostrativo: "border-sky-600 text-sky-800 bg-sky-50 dark:text-sky-300 dark:bg-sky-950/50",
  Próximamente: "border-zinc-500 text-zinc-700 bg-zinc-100 dark:text-zinc-300 dark:bg-zinc-800",
  Concepto: "border-violet-600 text-violet-800 bg-violet-50 dark:text-violet-300 dark:bg-violet-950/50",
  "Dato verificado": "border-emerald-600 text-emerald-800 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/50",
  "Escenario simulado": "border-sky-600 text-sky-800 bg-sky-50 dark:text-sky-300 dark:bg-sky-950/50",
  "Modelo Kiilonova": "border-violet-600 text-violet-800 bg-violet-50 dark:text-violet-300 dark:bg-violet-950/50",
};

/** Etiqueta obligatoria de procedencia del dato (regla 0.3.1). */
export function Tag({ kind, label }: { kind: TagKind; label?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide ${STYLES[kind]}`}
    >
      {label ?? kind}
    </span>
  );
}
