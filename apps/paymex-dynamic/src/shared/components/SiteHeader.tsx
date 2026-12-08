import type { ReactNode } from "react";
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
        <a href="#" className="flex items-center gap-2 font-semibold">
          <Logo />
          <span>
            Pay Mex <span className="text-pm-deep dark:text-pm-accent">{product}</span>
          </span>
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

/** Marca propia en SVG (sin imágenes de terceros). */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0B3D2E" />
      <path d="M9 22V10h7a4 4 0 0 1 0 8h-7" fill="none" stroke="#19C37D" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23" cy="22" r="2.4" fill="#C8A24A" />
    </svg>
  );
}
