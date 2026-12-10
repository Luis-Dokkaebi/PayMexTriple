"use client";

import { DEMO_PEOPLE, REQUIRED_APPROVER_ROLES, ROLE_LABEL, STATUS_LABEL, type ApprovalAction, type Person } from "@/shared/lib/fxcenter/approval";
import type { FxCenter } from "@/shared/components/fx/useFxCenter";

const ACTIONS: { label: string; action: ApprovalAction; who: Person["role"][] }[] = [
  { label: "Analizar", action: { type: "analizar" }, who: ["analista"] },
  { label: "Enviar a aprobación", action: { type: "enviar_a_aprobacion" }, who: ["analista", "tesoreria"] },
  { label: "Aprobar", action: { type: "aprobar" }, who: ["analista", "tesoreria", "cfo"] },
  { label: "Revisión legal", action: { type: "revision_legal" }, who: ["legal"] },
  { label: "Solicitar cotización", action: { type: "solicitar_cotizacion", integrationAvailable: false, consent: true }, who: ["tesoreria"] },
  { label: "Marcar confirmada", action: { type: "confirmar", evidence: null }, who: ["tesoreria"] },
  { label: "Detener flujo", action: { type: "detener" }, who: ["cfo"] },
];

/**
 * Segregación de funciones y doble autorización: cada botón actúa como una persona demo distinta.
 * Los intentos indebidos (p. ej., que el analista apruebe lo que preparó) se registran como rechazados.
 */
export function ApprovalFlow({ center }: { center: FxCenter }) {
  const { approval } = center;
  const signed = new Set(approval.approvals.map((a) => a.role));
  return (
    <section aria-labelledby="aprob-title" className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="aprob-title" className="text-lg font-semibold">Aprobaciones con segregación de funciones</h3>
        <p className="text-xs text-zinc-400">Estado: <strong className="text-zinc-100">{STATUS_LABEL[approval.status]}</strong>{approval.stopped ? " · detenido" : ""}</p>
      </div>
      <ul className="flex flex-wrap gap-2 text-xs" aria-label="Firmas requeridas">
        {REQUIRED_APPROVER_ROLES.map((r) => (
          <li key={r} className={`rounded-full px-2.5 py-1 ${signed.has(r) ? "bg-emerald-400/20 text-emerald-200" : "bg-white/5 text-zinc-400"}`}>{ROLE_LABEL[r]}: {signed.has(r) ? "firmó" : "pendiente"}</li>
        ))}
        <li className={`rounded-full px-2.5 py-1 ${approval.legalReviewed ? "bg-emerald-400/20 text-emerald-200" : "bg-white/5 text-zinc-400"}`}>Jurídico: {approval.legalReviewed ? "revisó (preliminar)" : "pendiente"}</li>
      </ul>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="text-[11px] uppercase text-zinc-400">
            <tr><th scope="col" className="py-1 pr-2">Acción</th>{DEMO_PEOPLE.map((p) => <th key={p.id} scope="col" className="px-1 py-1">{ROLE_LABEL[p.role]}</th>)}</tr>
          </thead>
          <tbody>
            {ACTIONS.map((a) => (
              <tr key={a.label} className="border-t border-white/5">
                <th scope="row" className="py-1.5 pr-2 font-medium">{a.label}</th>
                {DEMO_PEOPLE.map((p) => (
                  <td key={p.id} className="px-1 py-1.5">
                    {a.who.includes(p.role) ? (
                      <button type="button" onClick={() => center.dispatch(a.action, p)} className="rounded-md border border-white/15 px-2 py-1 hover:bg-white/10" aria-label={`${a.label} como ${p.name}`}>
                        como {ROLE_LABEL[p.role]}
                      </button>
                    ) : <span className="text-zinc-600" aria-hidden>—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p aria-live="polite" className={`text-xs ${center.lastMessage?.ok ? "text-emerald-300" : "text-amber-300"}`}>{center.lastMessage?.text ?? "Prueba: el analista no puede aprobar lo que preparó."}</p>
      <details className="text-xs">
        <summary className="cursor-pointer text-zinc-300">Bitácora de auditoría ({approval.log.length})</summary>
        <ol className="mt-2 max-h-48 space-y-1 overflow-y-auto font-mono text-[11px]">
          {approval.log.map((e) => (
            <li key={e.seq} className={e.result === "ok" ? "text-zinc-300" : "text-amber-300"}>#{e.seq} {e.actor} ({ROLE_LABEL[e.role]}) · {e.action} · {e.result} · {e.detail}</li>
          ))}
        </ol>
      </details>
      <button type="button" onClick={center.resetApproval} className="text-xs text-zinc-400 underline">Reiniciar flujo demo</button>
    </section>
  );
}
