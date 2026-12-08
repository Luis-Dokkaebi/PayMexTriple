/** Formatos de cifra del spec: $19,000 MXN · USD 1,000 · 19.00 MXN/USD. */

function grouped(n: number, decimals: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(n));
}

export function fmtMXN(n: number, decimals = 0): string {
  return `${n < 0 ? "−" : ""}$${grouped(n, decimals)} MXN`;
}

export function fmtUSD(n: number, decimals = 0): string {
  return `${n < 0 ? "−" : ""}USD ${grouped(n, decimals)}`;
}

export function fmtRate(n: number): string {
  return `${grouped(n, 2)} MXN/USD`;
}

export function fmtPct(n: number, decimals = 1): string {
  return `${(n * 100).toFixed(decimals)} %`;
}
