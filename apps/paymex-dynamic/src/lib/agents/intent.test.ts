import { describe, expect, test } from "vitest";
import { matchCategory, sanitizeIntent } from "./intent";

describe("intent", () => {
  test("maps known products to categories", () => {
    expect(matchCategory("botas para mujer").key).toBe("calzado");
    expect(matchCategory("Lámparas").key).toBe("iluminacion");
    expect(matchCategory("suéteres navideños personalizados").key).toBe("textil");
    expect(matchCategory("juguetes").key).toBe("juguetes");
  });
  test("falls back to general", () => {
    expect(matchCategory("termos de acero").key).toBe("general");
  });
  test("sanitizes input", () => {
    expect(sanitizeIntent("  <b>botas</b>   rojas ")).toBe("bbotas/b rojas");
    expect(sanitizeIntent("x".repeat(200))).toHaveLength(80);
  });
});
