import type { ApprovalState } from "@/shared/lib/fxcenter/approval";
import { DEMO_FLOWS } from "@/shared/lib/fxcenter/case";

const MATRIX = [
  { topic: "Forward OTC CNY/MXN o USD/MXN", rule: "Solo lo celebra una entidad autorizada (banco o casa de bolsa) con contrato marco. Pay Mex no es contraparte.", status: "Pendiente: sin contraparte verificada" },
  { topic: "Lenguaje comercial", rule: "No usar «seguro» sin aseguradora emisora, ni «garantizado», ni llamar «futuro» a un forward OTC.", status: "Controlado en textos de la demo" },
  { topic: "Recomendación personalizada", rule: "El comparador no elige por el cliente; cualquier recomendación requiere la figura autorizada que defina Jurídico.", status: "Mitigado: sin recomendación automática" },
  { topic: "Datos personales", rule: "Aviso de privacidad y consentimiento expreso antes de compartir datos con terceros.", status: "Pendiente: casilla de consentimiento solo demo" },
  { topic: "Prevención de lavado de dinero", rule: "Identificación del cliente y del beneficiario; integración con el proceso de la contraparte.", status: "Pendiente de integración" },
  { topic: "Incentivo de hasta $1,000", rule: "Términos de la promoción, tratamiento contable y fiscal, y que no constituya garantía cambiaria.", status: "Pendiente: revisión legal y contable" },
];

const PENDING = [
  "Fuente de mercado contratada y su licencia de uso (AG-01).",
  "Validación independiente del modelo y backtesting con datos reales (AG-13).",
  "Contrato marco y límites con al menos una contraparte autorizada (AG-18).",
  "Dictamen de abogados en México sobre figura, publicidad e incentivo.",
  "Firma de OC-88 antes de contarla como cobertura natural.",
];

/** Expediente documental, matriz de cumplimiento y validaciones pendientes. Ningún punto se marca «cumplido» sin evidencia. */
export function Compliance({ approval, onDownloadReport, onDownloadAudit }: { approval: ApprovalState; onDownloadReport: () => void; onDownloadAudit: () => void }) {
  const docs = [
    ...DEMO_FLOWS.map((f) => ({ name: `${f.document} · ${f.id}`, ok: f.certainty === "contractual", note: f.certainty })),
    { name: "Aprobaciones Tesorería + CFO", ok: approval.approvals.length >= 2, note: `${approval.approvals.length}/2 firmas` },
    { name: "Revisión legal preliminar", ok: approval.legalReviewed, note: approval.legalReviewed ? "registrada" : "pendiente" },
    { name: "Confirmación documental de contraparte", ok: approval.status === "confirmada_por_tercero", note: "sin integración" },
  ];
  return (
    <section aria-labelledby="cumpl-title" className="grid gap-4 xl:grid-cols-2">
      <div className="rounded-2xl border border-white/10 p-4">
        <h3 id="cumpl-title" className="font-semibold">Expediente de la operación</h3>
        <ul className="mt-2 space-y-1 text-xs">
          {docs.map((d) => (
            <li key={d.name} className="flex justify-between gap-2">
              <span><span aria-hidden className={d.ok ? "text-emerald-300" : "text-amber-300"}>{d.ok ? "● " : "○ "}</span>{d.name}</span>
              <span className="text-zinc-500">{d.ok ? "completo" : "pendiente"} · {d.note}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={onDownloadReport} className="rounded-full bg-sky-400 px-4 py-2 text-xs font-semibold text-[#070B14]">Descargar reporte de comité (.md)</button>
          <button type="button" onClick={onDownloadAudit} className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold">Bitácora de auditoría (.json)</button>
        </div>
      </div>
      <div className="space-y-3 rounded-2xl border border-white/10 p-4">
        <h3 className="font-semibold">Matriz de cumplimiento (para validar con abogados)</h3>
        <ul className="space-y-2 text-xs">
          {MATRIX.map((m) => (
            <li key={m.topic}><strong>{m.topic}.</strong> <span className="text-zinc-300">{m.rule}</span> <span className="block text-amber-300">{m.status}</span></li>
          ))}
        </ul>
        <h4 className="pt-1 text-sm font-semibold">Validaciones pendientes</h4>
        <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-300">{PENDING.map((p) => <li key={p}>{p}</li>)}</ul>
      </div>
    </section>
  );
}
