import { STATUS_LABEL, type OpStatus } from "../../lib/fxcenter/approval";
import type { FxAnalysis } from "../../lib/fxcenter/engine";
import { fmtMXN } from "../../lib/format";

const STATUS_ORDER: OpStatus[] = ["por_analizar", "en_revision", "propuesta_preparada", "enviada_a_contraparte", "confirmada_por_tercero"];

/** Tarjeta de exposición: qué se debe, cuándo, a qué tipo de referencia y en qué estado va. Nunca dice «cubierto» sin confirmación documental. */
export function ExposureCard({ analysis, status, compact = false }: { analysis: FxAnalysis; status: OpStatus; compact?: boolean }) {
  const { side, currency, amount, dueDays } = analysis.input;
  const idx = STATUS_ORDER.indexOf(status);
  return (
    <section aria-label="Exposición de la operación" className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-zinc-100">
      <p className="text-[11px] uppercase tracking-wide text-zinc-400">{side === "import" ? "Pago a proveedor en China" : "Cobro de cliente en el extranjero"}</p>
      <p className="mt-1 font-mono text-2xl font-semibold">{amount.toLocaleString("es-MX")} {currency}</p>
      <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
        <div><dt className="text-zinc-400">Vence en</dt><dd className="font-mono">{dueDays} días</dd></div>
        <div><dt className="text-zinc-400">Referencia</dt><dd className="font-mono">{analysis.reference.toFixed(4)} MXN/{currency}</dd></div>
        <div><dt className="text-zinc-400">Valor indicativo</dt><dd className="font-mono">{fmtMXN(analysis.exposureMxn)}</dd></div>
        <div><dt className="text-zinc-400">Peor escenario (p95)</dt><dd className="font-mono text-amber-300">{fmtMXN(analysis.scenarios.adverse.vsReferenceMxn)}</dd></div>
      </dl>
      <ol aria-label="Estado de la operación" className="mt-3 grid grid-cols-5 gap-1">
        {STATUS_ORDER.map((s, i) => (
          <li key={s} aria-current={s === status ? "step" : undefined} className="text-center">
            <span aria-hidden className={`block h-1.5 rounded-full ${i <= idx ? "bg-sky-400" : "bg-white/10"}`} />
            {!compact && <span className={`mt-1 block text-[10px] leading-tight ${s === status ? "font-semibold text-sky-200" : "text-zinc-500"}`}>{STATUS_LABEL[s]}</span>}
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[11px] text-zinc-400">Estado: <strong className="text-zinc-200">{STATUS_LABEL[status]}</strong>. Solo se marca «confirmada por tercero» con documento de la contraparte.</p>
    </section>
  );
}
