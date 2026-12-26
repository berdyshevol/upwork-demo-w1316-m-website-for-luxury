import data from "@/data/bracelets.json";

export type ImageView = "ring" | "line" | "macro";

export interface Bracelet {
  slug: string;
  name: string;
  description: string;
  material: string;
  price: number;
  palette: string[];
  beadSize: number;
  images: ImageView[];
}

export const BRACELETS: Bracelet[] = data as Bracelet[];
const BY_SLUG = new Map(BRACELETS.map((b) => [b.slug, b]));

export function getBracelet(slug: string): Bracelet | undefined {
  return BY_SLUG.get(slug);
}

export const MAX_STACK = 12;

/** Keep only known slugs, cap length. Order (and repeats) are the visitor's. */
export function sanitizeStack(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input.filter((s): s is string => typeof s === "string" && BY_SLUG.has(s)).slice(0, MAX_STACK);
}

export function parseItemsParam(raw: string | string[] | undefined): string[] | null {
  if (raw === undefined) return null;
  const s = Array.isArray(raw) ? raw.join(",") : raw;
  return sanitizeStack(s.split(",").map((x) => x.trim()).filter(Boolean));
}

export function stackTotal(slugs: string[]): number {
  return slugs.reduce((sum, s) => sum + (BY_SLUG.get(s)?.price ?? 0), 0);
}

export function formatPrice(n: number): string {
  return `$${n.toLocaleString("en-US")}`;
}

export const FEATURED = ["aurelia", "marisol", "celeste-lapis", "luna-moonstone"];
