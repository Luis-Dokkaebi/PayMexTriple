import { fmtUSD } from "@/shared/lib/format";
import type { TradeSignals } from "./TradeResults";

/** Aristas vivas entre orquestadores: A → B (¿llega para Navidad?) y B → Risk (pago en USD a 60 días). */
export function LiveEdges({ signals }: { signals: TradeSignals | null }) {
  const ab = signals ? (signals.onTime ? `Sí · ${signals.supplier}` : "No: adelanta el pedido o usa aéreo") : "esperando sourcing…";
  const br = signals
    ? signals.usdPayable > 0
      ? `${fmtUSD(signals.usdPayable)} a 60 días · costo de cobertura incluido en margen neto`
      : "Proveedor nacional: pago en MXN, sin exposición"
    : "esperando costo puesto…";
  const nodes = [
    ["A", "Market Intelligence"],
    ["B", "Global Sourcing"],
    ["R", "Pay Mex Risk"],
  ] as const;
  return (
    <div className="rounded-2xl border border-kiilo/40 p-4" aria-live="polite">
      <p className="text-xs font-semibold uppercase tracking-wide text-kiilo dark:text-kiilo-light">Aristas vivas entre orquestadores</p>
      <div className="mt-3 grid items-center gap-2 sm:grid-cols-[auto_1fr_auto_1fr_auto]">
        {nodes.map(([id, label], i) => (
          <div key={id} className="contents">
            <div className="rounded-xl bg-pm-deep px-3 py-2 text-center text-sm text-white dark:bg-pm-accent dark:text-pm-ink">
              <span className="font-mono">{id}</span> · {label}
            </div>
            {i < nodes.length - 1 && (
              <div className="flex flex-col items-center text-center text-xs">
                <svg viewBox="0 0 100 8" className="h-2 w-full" aria-hidden preserveAspectRatio="none">
                  <line x1="0" y1="4" x2="100" y2="4" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" className={signals ? "anim-dash text-kiilo" : "text-zinc-400"} />
                </svg>
                <span className="mt-1 font-semibold">{i === 0 ? "¿Llega antes del 15 dic?" : "Exposición cambiaria"}</span>
                <span className="text-zinc-600 dark:text-zinc-300">{i === 0 ? ab : br}</span>
              </div>
            )}
          </div>
        ))}
      </div>
      {signals && signals.pruned.length > 0 && (
        <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-300">Autoevolución: {signals.pruned.length} proveedor(es) podado(s) del grafo por no llegar a tiempo.</p>
      )}
    </div>
  );
}
