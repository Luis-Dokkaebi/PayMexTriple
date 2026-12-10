"use client";

import { useMemo, useRef, useState } from "react";
import { DEMO_INPUT, analyzeOperation, type FxAnalysis, type OperationInput } from "../../lib/fxcenter/engine";
import { indicativePremium, type PremiumBreakdown } from "../../lib/fxcenter/premium";
import { runAgents, type AgentRun } from "../../lib/fxcenter/agents";
import { INITIAL_APPROVAL, step, type ApprovalAction, type ApprovalState, type Person } from "../../lib/fxcenter/approval";

export type EditableInput = Pick<OperationInput, "side" | "currency" | "amount" | "dueDays" | "budgetRate" | "shiftPct" | "market">;

export interface FxCenter {
  input: OperationInput;
  setInput: (patch: Partial<EditableInput>) => void;
  analysis: FxAnalysis | null;
  error: string | null;
  premium: PremiumBreakdown | null;
  runs: AgentRun[];
  approval: ApprovalState;
  lastMessage: { ok: boolean; text: string } | null;
  dispatch: (action: ApprovalAction, person: Person) => boolean;
  resetApproval: () => void;
}

/** Estado único del Centro de Riesgo Cambiario: la misma operación demo alimenta los tres sitios. */
export function useFxCenter(initial: OperationInput = DEMO_INPUT): FxCenter {
  const [input, setRaw] = useState<OperationInput>(initial);
  const [approval, setApproval] = useState<ApprovalState>(INITIAL_APPROVAL);
  // Copia síncrona: permite encadenar dos transiciones en un mismo clic sin leer un estado viejo.
  const approvalRef = useRef<ApprovalState>(INITIAL_APPROVAL);
  const [lastMessage, setLastMessage] = useState<FxCenter["lastMessage"]>(null);

  const computed = useMemo(() => {
    try {
      const analysis = analyzeOperation(input);
      const premium = indicativePremium({ market: input.market, currency: input.currency, side: input.side, amount: input.amount, dueDays: input.dueDays });
      return { analysis, premium, runs: runAgents(analysis, premium), error: null };
    } catch (e: unknown) {
      return { analysis: null, premium: null, runs: [] as AgentRun[], error: e instanceof Error ? e.message : "Entrada no válida" };
    }
  }, [input]);

  function setInput(patch: Partial<EditableInput>) {
    setRaw((prev) => ({ ...prev, ...patch }));
    approvalRef.current = INITIAL_APPROVAL;
    setApproval(INITIAL_APPROVAL);
    setLastMessage(null);
  }

  function dispatch(action: ApprovalAction, person: Person): boolean {
    const res = step(approvalRef.current, action, person);
    approvalRef.current = res.state;
    setApproval(res.state);
    setLastMessage({ ok: res.ok, text: res.reason });
    return res.ok;
  }

  return { input, setInput, ...computed, approval, lastMessage, dispatch, resetApproval: () => { approvalRef.current = INITIAL_APPROVAL; setApproval(INITIAL_APPROVAL); setLastMessage(null); } };
}

/** Descarga un texto como archivo en el navegador; sin servidor, sin datos del cliente fuera del equipo. */
export function downloadText(filename: string, text: string, type = "text/markdown"): void {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
