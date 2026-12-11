import { describe, expect, it } from "vitest";
import { analyzeOperation } from "../fxcenter/engine";
import { GLOSSARY } from "../fxcenter/glossary";
import { EXPERIENCE_PROFILES } from "./experience";
import { GUIDE_LENGTH, GUIDE_STEPS, clampStep, guideProgress, isLastStep, nextStep, previousStep, statusSummary } from "./guide";
import { INCISOS, openShockEdges, visibleShockLog } from "./incisos";
import { INITIAL_PHONE_STATE, PHONE_SCREENS, phoneReducer, toOperationInput, trackingItems, validateDraft, type PhoneState } from "./phone";
import { VIDEO_SCENES, VIDEO_TARGET_SECONDS, resolveVideoSource, toWebVTT, totalDuration, transcript } from "./video";

describe("guía «Cómo usar la plataforma»", () => {
  it("tiene los 12 pasos numerados en orden", () => {
    expect(GUIDE_LENGTH).toBe(12);
    expect(GUIDE_STEPS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it("explica por qué un paso no está disponible", () => {
    const notAvailable = GUIDE_STEPS.filter((s) => s.status === "no-implementado");
    expect(notAvailable.length).toBeGreaterThan(0);
    notAvailable.forEach((s) => expect(s.statusNote).toBeTruthy());
  });

  it("no ofrece carga de documentos ni cotización real porque no existen", () => {
    expect(GUIDE_STEPS[3].status).toBe("no-implementado");
    expect(GUIDE_STEPS[9].status).toBe("no-implementado");
    expect(GUIDE_STEPS[10].status).toBe("no-implementado");
  });

  it("navega sin salirse de los límites", () => {
    expect(previousStep(0)).toBe(0);
    expect(nextStep(GUIDE_LENGTH - 1)).toBe(GUIDE_LENGTH - 1);
    expect(nextStep(3)).toBe(4);
    expect(clampStep(Number.NaN)).toBe(0);
    expect(clampStep(99)).toBe(GUIDE_LENGTH - 1);
    expect(isLastStep(GUIDE_LENGTH - 1)).toBe(true);
    expect(isLastStep(0)).toBe(false);
  });

  it("calcula el progreso de la barra", () => {
    expect(guideProgress(0)).toBeCloseTo(1 / 12);
    expect(guideProgress(11)).toBe(1);
  });

  it("resume cuántos pasos funcionan, se simulan o faltan", () => {
    const s = statusSummary();
    expect(s.disponible + s.simulado + s["no-implementado"]).toBe(GUIDE_LENGTH);
  });

  it("todo término de la guía tiene definición en el glosario", () => {
    GUIDE_STEPS.flatMap((s) => s.terms).forEach((t) => expect(GLOSSARY[t]).toBeTruthy());
  });
});

describe("perfiles por experiencia", () => {
  it("C no satura al cliente con métricas avanzadas; A y B sí las muestran", () => {
    expect(EXPERIENCE_PROFILES.C.showAdvancedMetrics).toBe(false);
    expect(EXPERIENCE_PROFILES.B.showAdvancedMetrics).toBe(true);
    expect(EXPERIENCE_PROFILES.A.showAdvancedMetrics).toBe(true);
  });

  it("todas las anclas apuntan a un id de la página", () => {
    Object.values(EXPERIENCE_PROFILES).forEach((p) => Object.values(p.anchors).forEach((a) => expect(a).toMatch(/^#[a-z0-9-]+$/)));
  });
});

describe("aplicación del teléfono (demo)", () => {
  it("tiene las 7 pantallas pedidas más la del Inciso de cada link", () => {
    expect(PHONE_SCREENS.map((s) => s.label)).toEqual(["Inicio", "Inciso", "Operación", "Exposición", "Escenarios", "Alternativas", "Resumen", "Seguimiento"]);
  });

  it("arranca con el ejemplo precargado y válido", () => {
    expect(validateDraft(INITIAL_PHONE_STATE.draft).ok).toBe(true);
    expect(() => analyzeOperation(toOperationInput(INITIAL_PHONE_STATE.applied))).not.toThrow();
  });

  it("avanza y retrocede sin salirse de la primera ni la última pantalla", () => {
    expect(phoneReducer(INITIAL_PHONE_STATE, { type: "back" }).screen).toBe("inicio");
    const last = phoneReducer(INITIAL_PHONE_STATE, { type: "go", screen: "seguimiento" });
    expect(phoneReducer(last, { type: "next" }).screen).toBe("seguimiento");
    expect(phoneReducer(INITIAL_PHONE_STATE, { type: "next" }).screen).toBe("inciso");
  });

  it("explica cómo corregir un monto o plazo inválido y no cambia el cálculo", () => {
    const s = phoneReducer(INITIAL_PHONE_STATE, { type: "edit", patch: { amount: "abc", dueDays: "500" } });
    const after = phoneReducer(s, { type: "submit" });
    expect(after.errors.amount).toMatch(/monto/);
    expect(after.errors.dueDays).toMatch(/1 y 366/);
    expect(after.applied).toEqual(INITIAL_PHONE_STATE.applied);
  });

  it("acepta montos con comas y usa el presupuesto por defecto si el campo queda vacío", () => {
    const s = phoneReducer(INITIAL_PHONE_STATE, { type: "edit", patch: { currency: "USD", amount: "50,000", budget: "" } });
    const after = phoneReducer(s, { type: "submit" });
    expect(after.errors).toEqual({});
    expect(after.applied).toMatchObject({ currency: "USD", amount: 50_000, budgetRate: 19.4 });
    expect(after.screen).toBe("exposicion");
  });

  it("propone el presupuesto de la nueva moneda al cambiarla", () => {
    const s = phoneReducer(INITIAL_PHONE_STATE, { type: "edit", patch: { currency: "USD" } });
    expect(s.draft.budget).toBe("19.4");
  });

  it("la cobertura natural demo solo aplica al importar en CNY", () => {
    expect(toOperationInput({ ...INITIAL_PHONE_STATE.applied, currency: "USD" }).offsetAmount).toBe(0);
    expect(toOperationInput(INITIAL_PHONE_STATE.applied).offsetAmount).toBe(300_000);
  });

  it("pide confirmación explícita antes de registrar la revisión, y se puede cancelar", () => {
    const asking = phoneReducer(INITIAL_PHONE_STATE, { type: "requestReview" });
    expect(asking.review).toBe("confirmando");
    expect(phoneReducer(asking, { type: "cancelReview" }).review).toBe("sin_solicitar");
    const done = phoneReducer(asking, { type: "confirmReview" });
    expect(done.review).toBe("registrada_en_demo");
    expect(done.screen).toBe("seguimiento");
    // Confirmar sin pedir antes no hace nada.
    expect(phoneReducer(INITIAL_PHONE_STATE, { type: "confirmReview" }).review).toBe("sin_solicitar");
  });

  it("el seguimiento nunca muestra cotización, confirmación ni conciliación como hechas", () => {
    let s: PhoneState = phoneReducer(INITIAL_PHONE_STATE, { type: "generateReport" });
    s = phoneReducer(phoneReducer(s, { type: "requestReview" }), { type: "confirmReview" });
    const byLabel = Object.fromEntries(trackingItems(s).map((i) => [i.label, i]));
    expect(byLabel["Reporte"].status).toBe("hecho");
    expect(byLabel["Revisión humana"].status).toBe("pendiente");
    expect(byLabel["Revisión humana"].note).toMatch(/no se envió/);
    ["Cotización con contraparte", "Confirmación de cobertura", "Conciliación"].forEach((l) => expect(byLabel[l].status).toBe("no-disponible"));
  });

  it("datos nuevos borran el reporte y la solicitud de la operación anterior", () => {
    let s = phoneReducer(INITIAL_PHONE_STATE, { type: "generateReport" });
    s = phoneReducer(phoneReducer(s, { type: "requestReview" }), { type: "confirmReview" });
    const after = phoneReducer(phoneReducer(s, { type: "edit", patch: { amount: "10000" } }), { type: "submit" });
    expect(after.reportGenerated).toBe(false);
    expect(after.review).toBe("sin_solicitar");
  });

  it("reiniciar vuelve al ejemplo inicial", () => {
    const s = phoneReducer(phoneReducer(INITIAL_PHONE_STATE, { type: "edit", patch: { amount: "1" } }), { type: "go", screen: "resumen" });
    expect(phoneReducer(s, { type: "reset" })).toEqual(INITIAL_PHONE_STATE);
  });
});

describe("video explicativo", () => {
  it("dura entre 90 y 120 segundos y las escenas son contiguas", () => {
    const total = totalDuration();
    expect(total).toBeGreaterThanOrEqual(VIDEO_TARGET_SECONDS.min);
    expect(total).toBeLessThanOrEqual(VIDEO_TARGET_SECONDS.max);
    VIDEO_SCENES.forEach((s, i) => {
      expect(s.end).toBeGreaterThan(s.start);
      if (i > 0) expect(s.start).toBe(VIDEO_SCENES[i - 1].end);
    });
  });

  it("cubre las 8 escenas del guion", () => {
    expect(VIDEO_SCENES).toHaveLength(8);
    expect(VIDEO_SCENES[5].narration).toMatch(/prima de opción no es una prima de seguro/);
    expect(VIDEO_SCENES[6].narration).toMatch(/No mueven dinero/);
  });

  it("genera WebVTT válido", () => {
    const vtt = toWebVTT();
    expect(vtt.startsWith("WEBVTT\n\n1\n00:00:00.000 --> 00:00:13.000\n")).toBe(true);
    expect(vtt.match(/-->/g)).toHaveLength(8);
    expect(vtt).toContain("00:01:35.000 --> 00:01:48.000");
  });

  it("genera la transcripción con marca de tiempo", () => {
    const t = transcript();
    expect(t[0]).toMatchObject({ time: "00:00", title: "El problema" });
    expect(t[7].time).toBe("01:35");
  });

  it("solo acepta un MP4 por HTTPS o una ruta local", () => {
    expect(resolveVideoSource(undefined)).toBeNull();
    expect(resolveVideoSource("  ")).toBeNull();
    expect(resolveVideoSource("/video/explicativo.mp4")).toBe("/video/explicativo.mp4");
    expect(resolveVideoSource("https://cdn.example.com/v/paymex.mp4")).toBe("https://cdn.example.com/v/paymex.mp4");
    expect(resolveVideoSource("http://cdn.example.com/v.mp4")).toBeNull();
    expect(resolveVideoSource("javascript:alert(1)//.mp4")).toBeNull();
    expect(resolveVideoSource("//evil.example.com/v.mp4")).toBeNull();
    expect(resolveVideoSource("https://cdn.example.com/v.webm")).toBeNull();
  });
});

describe("Incisos A, B y C en el teléfono", () => {
  it("hay un Inciso por link, con tesis, 3 hipótesis y 3 teoremas", () => {
    (["A", "B", "C"] as const).forEach((k) => {
      const c = INCISOS[k];
      expect(c.code).toBe(k);
      expect(c.thesis.length).toBeGreaterThan(80);
      expect(c.hypotheses).toHaveLength(3);
      expect(c.theorems.map((t) => t.id)).toEqual([1, 2, 3].map((n) => `${k}.${n}`));
      Object.values(c.anchors).forEach((a) => expect(a).toMatch(/^#[a-z0-9-]+$/));
    });
  });

  it("todas las aristas apuntan a agentes que existen", () => {
    Object.values(INCISOS).forEach((c) => {
      const ids = new Set(c.agents.map((a) => a.id));
      [...c.baseEdges, ...c.shock.edges].forEach(([from, to]) => {
        expect(ids.has(from)).toBe(true);
        expect(ids.has(to)).toBe(true);
      });
    });
  });

  it("el choque abre las aristas que pide cada documento", () => {
    expect(INCISOS.A.shock.edges).toEqual(expect.arrayContaining([["A3", "A4"], ["A1", "A5"]]));
    expect(INCISOS.B.shock.edges.some(([f, t]) => f === "FX-05" && t === "FX-06")).toBe(true);
    expect(INCISOS.B.shock.edges.some(([f, t]) => f === "FX-04" && t === "FX-07")).toBe(true);
    expect(INCISOS.C.shock.edges).toEqual(expect.arrayContaining([["A", "B"], ["B", "R"]]));
  });

  it("revela aristas y log paso a paso sin salirse del rango", () => {
    const c = INCISOS.A;
    expect(openShockEdges(c, 0)).toHaveLength(0);
    expect(openShockEdges(c, 2)).toHaveLength(2);
    expect(openShockEdges(c, 99)).toHaveLength(c.shock.edges.length);
    expect(visibleShockLog(c, -1)).toHaveLength(0);
    expect(visibleShockLog(c, 99)).toHaveLength(c.shock.log.length);
  });

  it("no promete garantías: el capital conservado de A se presenta como hipótesis", () => {
    expect(INCISOS.A.hypotheses[2]).toMatch(/hipótesis/);
    Object.values(INCISOS).forEach((c) => expect(`${c.thesis} ${c.hypotheses.join(" ")}`).not.toMatch(/garantiza(mos)? /i));
  });
});
