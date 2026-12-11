import type { ReactNode } from "react";
import { BRAND_NAME, BrandMark, BrandWordmark } from "./Brand";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  href: string;
  label: string;
}

export function SiteHeader({ product, nav, badge, actions }: { product: string; nav: NavItem[]; badge?: string; actions?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-pm-paper/85 backdrop-blur dark:border-zinc-800 dark:bg-pm-ink/85">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-black">
        Saltar al contenido
      </a>
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <a href="#" aria-label={`${BRAND_NAME} ${product}, ir al inicio`} className="flex items-center gap-2.5 font-semibold text-zinc-950 dark:text-white">
          <BrandMark className="h-8 w-auto shrink-0 sm:hidden lg:block xl:hidden" />
          <BrandWordmark className="hidden h-[18px] w-auto shrink-0 sm:block lg:hidden xl:block" />
          <span className="border-l border-zinc-300 pl-2.5 text-sm leading-tight text-pm-deep dark:border-zinc-700 dark:text-pm-accent">{product}</span>
        </a>
        {badge && (
          <span className="hidden rounded-full bg-pm-gold/20 px-2 py-0.5 text-xs font-medium text-amber-900 sm:inline dark:text-pm-gold">
            {badge}
          </span>
        )}
        <nav aria-label="Secciones" className="ml-auto hidden gap-4 text-sm lg:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="text-zinc-600 hover:text-pm-deep dark:text-zinc-300 dark:hover:text-pm-accent">
              {n.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          {actions}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

/** Símbolo de la marca Paymex BTC (se conserva el nombre `Logo` por compatibilidad). */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex text-zinc-950 dark:text-white" style={{ height: size }}>
      <BrandMark className="h-full w-auto" />
    </span>
  );
}
