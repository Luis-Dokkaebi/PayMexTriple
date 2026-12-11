import type { ReactNode } from "react";
import { BRAND_NAME, BrandWordmark } from "./Brand";

export const LEGAL_NOTICE =
  "Concepto de producto con fines de presentación. No constituye oferta de valores, seguro, derivado ni asesoría financiera. Cualquier cobertura se contratará con entidades autorizadas y bajo la regulación aplicable (CNBV, Banxico, CNSF, según corresponda).";

export function LegalFooter({ children, poweredBy = true }: { children?: ReactNode; poweredBy?: boolean }) {
  return (
    <footer className="border-t border-zinc-200 bg-pm-ink px-4 py-12 text-zinc-300 dark:border-zinc-800">
      <div className="mx-auto max-w-6xl space-y-6 text-sm">
        <BrandWordmark className="h-7 w-auto text-white" title={BRAND_NAME} />
        {children}
        <p className="max-w-4xl leading-relaxed">
          <strong className="text-pm-paper">Aviso legal. </strong>
          {LEGAL_NOTICE}
        </p>
        <p className="text-zinc-400">
          Etiquetas de datos: <span className="font-mono">Verificado</span> · <span className="font-mono">Estimado</span> ·{" "}
          <span className="font-mono">Demostrativo</span>. Ninguna cifra demostrativa representa clientes, ventas, cotizaciones
          ni rendimientos reales.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-4 text-zinc-400">
          <span>© {new Date().getFullYear()} Pay Mex · Concepto de producto</span>
          {poweredBy && (
            <span>
              Powered by <span className="font-semibold text-kiilo-light">Kiilonova</span>
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
