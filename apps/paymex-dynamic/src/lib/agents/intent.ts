import catalog from "@/data/demo/catalog.json";

export type CategoryKey = keyof typeof catalog;
export type Category = (typeof catalog)[CategoryKey];

export function normalize(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Interpreta la intención: identifica la categoría semántica del producto. */
export function matchCategory(intent: string): { key: CategoryKey; category: Category } {
  const words = normalize(intent).split(/[^a-z0-9ñ]+/).filter(Boolean);
  const keys = Object.keys(catalog) as CategoryKey[];
  const key = keys.find((k) => catalog[k].keywords.some((kw) => words.includes(normalize(kw)))) ?? "general";
  return { key, category: catalog[key] };
}

export const MAX_INTENT_LENGTH = 80;

export function sanitizeIntent(raw: string): string {
  return raw.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, MAX_INTENT_LENGTH);
}
