// Genera los archivos base (config + layout) de cada app. No toca page.tsx ni componentes propios.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const apps = [
  {
    name: "paymex-fx-shield",
    title: "Pay Mex FX Shield · Seguro cambiario integrado",
    description: "Vendiste en dólares. Cobras en 60 días. Pay Mex FX Shield protege el valor de tu operación durante 30, 60 o 90 días.",
  },
  {
    name: "paymex-risk-treasury",
    title: "Pay Mex Risk & Treasury · Protección del valor comercial",
    description: "Pay Mex Risk detecta cuánto puedes perder por tipo de cambio, cuánto cuesta protegerte y qué institución puede asumir ese riesgo.",
  },
  {
    name: "paymex-dynamic",
    title: "Pay Mex Dynamic · Dime qué quieres vender",
    description: "Trade + Risk como software vivo de agentes semánticos, autorrecursivos y autoevolutivos. Powered by Kiilonova.",
  },
];

const write = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

for (const app of apps) {
  const dir = join(root, "apps", app.name);
  write(join(dir, "package.json"), JSON.stringify({
    name: app.name,
    version: "1.0.0",
    private: true,
    scripts: { dev: "next dev", build: "next build", start: "next start", lint: "next lint", typecheck: "tsc --noEmit" },
    dependencies: { katex: "^0.16.22", next: "15.5.29", react: "^19.1.0", "react-dom": "^19.1.0" },
    devDependencies: {
      "@tailwindcss/postcss": "^4.3.5",
      "@types/node": "^22",
      "@types/react": "^19",
      "@types/react-dom": "^19",
      tailwindcss: "^4.3.5",
      typescript: "~5.9.3",
    },
  }, null, 2) + "\n");

  write(join(dir, "tsconfig.json"), JSON.stringify({
    compilerOptions: {
      target: "ES2020",
      lib: ["dom", "dom.iterable", "esnext"],
      allowJs: false,
      skipLibCheck: true,
      strict: true,
      noEmit: true,
      esModuleInterop: true,
      module: "esnext",
      moduleResolution: "bundler",
      resolveJsonModule: true,
      isolatedModules: true,
      jsx: "preserve",
      incremental: true,
      plugins: [{ name: "next" }],
      paths: { "@/*": ["./src/*"] },
    },
    include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
    exclude: ["node_modules"],
  }, null, 2) + "\n");

  write(join(dir, "next.config.ts"), `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
`);

  write(join(dir, "postcss.config.mjs"), `export default { plugins: { "@tailwindcss/postcss": {} } };\n`);

  write(join(dir, "src/app/globals.css"), `@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --color-pm-deep: #0b3d2e;
  --color-pm-accent: #19c37d;
  --color-pm-gold: #c8a24a;
  --color-pm-ink: #0f1115;
  --color-pm-paper: #f7f7f5;
  --color-kiilo: #6b4eff;
  --color-kiilo-light: #a897ff;
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-jetbrains), ui-monospace, monospace;
}

html {
  scroll-behavior: smooth;
}

body {
  @apply bg-pm-paper text-pm-ink antialiased dark:bg-pm-ink dark:text-pm-paper;
}

:focus-visible {
  outline: 2px solid var(--color-pm-accent);
  outline-offset: 2px;
}

@keyframes fade-up {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}
@keyframes node-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}
@keyframes dash-flow {
  to { stroke-dashoffset: -24; }
}
.anim-fade-up { animation: fade-up 0.5s ease-out both; }
.anim-pulse { animation: node-pulse 1.2s ease-in-out infinite; }
.anim-dash { stroke-dasharray: 6 6; animation: dash-flow 1s linear infinite; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}
`);

  write(join(dir, "src/app/layout.tsx"), `import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { themeInitScriptFor } from "@/shared/lib/theme";
import "katex/dist/katex.min.css";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: ${JSON.stringify(app.title)},
  description: ${JSON.stringify(app.description)},
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F7F5" },
    { media: "(prefers-color-scheme: dark)", color: "#0F1115" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning className={\`\${inter.variable} \${mono.variable}\`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScriptFor("system") }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
`);

  write(join(dir, "src/app/icon.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0B3D2E"/><path d="M9 22V10h7a4 4 0 0 1 0 8h-7" fill="none" stroke="#19C37D" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="22" r="2.4" fill="#C8A24A"/></svg>\n`);
}
console.log("scaffold listo");
