import { describe, expect, test } from "vitest";
import { fmtMXN, fmtPct, fmtRate, fmtUSD } from "./format";

describe("format", () => {
  test("MXN", () => {
    expect(fmtMXN(19000)).toBe("$19,000 MXN");
    expect(fmtMXN(-14000)).toBe("−$14,000 MXN");
    expect(fmtMXN(1234.56, 2)).toBe("$1,234.56 MXN");
  });
  test("USD", () => {
    expect(fmtUSD(1000)).toBe("USD 1,000");
  });
  test("rate", () => {
    expect(fmtRate(19)).toBe("19.00 MXN/USD");
    expect(fmtRate(17.6)).toBe("17.60 MXN/USD");
  });
  test("percent", () => {
    expect(fmtPct(0.015)).toBe("1.5 %");
    expect(fmtPct(0.12, 0)).toBe("12 %");
  });
});
