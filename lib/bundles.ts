import data from "@/data/bundles.json";
import { parseRef, type Item } from "./catalog";

/** A ready-made set of ordinary products. Its price is always the sum of its pieces. */
export interface Bundle {
  slug: string;
  kind: "stack" | "gift-set";
  name: string;
  pieces: string[];
  description: string;
}

export const BUNDLES = data as Bundle[];
export const STACKS = BUNDLES.filter((b) => b.kind === "stack");
export const GIFT_SETS = BUNDLES.filter((b) => b.kind === "gift-set");

export const getBundle = (kind: Bundle["kind"], slug: string) => BUNDLES.find((b) => b.kind === kind && b.slug === slug);
export const bundleHref = (b: Bundle) => `/${b.kind === "stack" ? "stacks" : "gifts"}/${b.slug}`;
export const itemsOf = (refs: string[]): Item[] => refs.map(parseRef).filter((i): i is Item => i !== null);
export const totalOf = (refs: string[]): number => itemsOf(refs).reduce((n, i) => n + i.price, 0);
