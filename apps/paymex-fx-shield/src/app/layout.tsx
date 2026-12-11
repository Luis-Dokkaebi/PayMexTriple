import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { themeInitScriptFor } from "@/shared/lib/theme";
import "katex/dist/katex.min.css";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://paymex-fx-shield.vercel.app"),
  title: "Pay Mex FX Shield · Motor cuantitativo de cobertura y ciberdefensa",
  description: "Vendiste en dólares. Cobras en 60 días. Pay Mex FX Shield protege el valor de tu operación durante 30, 60 o 90 días.",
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
    <html lang="es-MX" suppressHydrationWarning className={`${inter.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScriptFor("dark") }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
