import data from "@/data/products.json";
import { BEADS, type Bead, type BeadId } from "./beads";
import { OPTIONS, OPTION_ORDER, type OptionId, type OptionValue } from "./options";

/** `span`: how much of a six-column row one piece takes when the whole shop is on show. */
export const CATEGORIES = {
  bracelets: { label: "Bracelets", span: 2, one: "bracelet", intro: "Fine strands in gold-filled, silver, pearl and natural stone, sized to be worn together." },
  necklaces: { label: "Necklaces", span: 3, one: "necklace", intro: "The same strands, longer. Made to match the bracelets and to layer." },
  earrings: { label: "Earrings", span: 2, one: "pair of earrings", intro: "Beaded hoops and pearl drops that finish a stack without shouting over it." },
  rings: { label: "Rings", span: 2, one: "ring", intro: "A line of beads for the finger. Wear one, or three." },
} as const satisfies Record<string, { label: string; span: 2 | 3 | 6; one: string; intro: string }>;
export type Category = keyof typeof CATEGORIES;
export const CATEGORY_IDS = Object.keys(CATEGORIES) as Category[];

export interface Strand {
  /** Bead diameter in millimetres. */
  size: number;
  /** Repeating bead pattern. "metal" follows the chosen finish. */
  pattern: string[];
  shape?: "disc";
  /** Earrings: a single drop instead of a hoop. */
  drop?: boolean;
}

export interface Product {
  slug: string;
  name: string;
  category: Category;
  /** Price of the default variant, in whole dollars. */
  price: number;
  addedOn: string;
  material: string;
  description: string;
  strand: Strand;
  /** Which values of each option this product offers ("A-Z" = all letters). */
  options: Partial<Record<OptionId, string[] | "A-Z">>;
  /** Price change per chosen value, e.g. { "silver": -14 }. */
  adjust?: Record<string, number>;
  /** true = everything; or a list of value combinations that are out of stock. */
  soldOut?: true | string[][];
  pairsWith: string[];
  /** Designs that differ only in bead size share a line, and each links to the other. */
  line?: string;
}

export const PRODUCTS = data as unknown as Product[];
const BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));
export const getProduct = (slug: string): Product | undefined => BY_SLUG.get(slug);

/** The same design in every bead size it is made in, finest first; empty when there is only one. */
export function beadSizesOf(p: Product): Product[] {
  const all = p.line ? PRODUCTS.filter((q) => q.line === p.line && q.category === p.category) : [];
  return all.length > 1 ? all.sort((a, b) => a.strand.size - b.strand.size) : [];
}
/** The finest and the largest bead in the shop, in millimetres. */
export const BEAD_RANGE = { min: Math.min(...PRODUCTS.map((p) => p.strand.size)), max: Math.max(...PRODUCTS.map((p) => p.strand.size)) };
/** What to wear with a piece: for a bracelet the necklaces, earrings and rings made to match it; for those, their own partners. */
export const wornWith = (p: Product): Product[] =>
  p.category === "bracelets" ? PRODUCTS.filter((q) => q.category !== "bracelets" && q.pairsWith.includes(p.slug)) : p.pairsWith.flatMap((s) => getProduct(s) ?? []);

// --- Options and variants ---------------------------------------------------

/** One chosen value per option the product has, e.g. { finish: "silver", size: "petite" }.
 *  A missing letter means that nobody has chosen one: pictures then show an A, but it cannot be bought. */
export type Selection = Partial<Record<OptionId, string>>;

export interface ProductOption {
  id: OptionId;
  label: string;
  values: OptionValue[];
}

export function optionsOf(p: Product): ProductOption[] {
  return OPTION_ORDER.filter((id) => p.options[id]).map((id) => {
    const offered = p.options[id]!;
    const all: OptionValue[] = OPTIONS[id].values;
    return { id, label: OPTIONS[id].label, values: offered === "A-Z" ? all : all.filter((v) => offered.includes(v.id)) };
  });
}

function defaultValue(o: ProductOption): string {
  const preferred = (OPTIONS[o.id] as { preferred?: string }).preferred;
  return o.values.find((v) => v.id === preferred)?.id ?? o.values[0].id;
}

/** Fills gaps with defaults and drops anything the product does not offer. */
export function completeSelection(p: Product, sel: Selection = {}): Selection {
  return Object.fromEntries(
    optionsOf(p).map((o) => [o.id, o.values.some((v) => v.id === sel[o.id]) ? sel[o.id]! : defaultValue(o)]),
  );
}

export function priceOf(p: Product, sel: Selection = {}): number {
  return Object.values(completeSelection(p, sel)).reduce((sum, v) => sum + (p.adjust?.[v] ?? 0), p.price);
}

export function isAvailable(p: Product, sel: Selection = {}): boolean {
  if (!p.soldOut) return true;
  if (p.soldOut === true) return false;
  const chosen = Object.values(completeSelection(p, sel));
  return !p.soldOut.some((combo) => combo.every((v) => chosen.includes(v)));
}

/** Lowest and highest price across the product, optionally with some values fixed. */
export function priceRange(p: Product, fixed: Selection = {}): { min: number; max: number } {
  let min = p.price;
  let max = p.price;
  for (const o of optionsOf(p)) {
    const values = o.values.filter((v) => !fixed[o.id] || v.id === fixed[o.id]);
    const deltas = (values.length ? values : o.values).map((v) => p.adjust?.[v.id] ?? 0);
    min += Math.min(...deltas);
    max += Math.max(...deltas);
  }
  return { min, max };
}

export function describeSelection(p: Product, sel: Selection): string {
  const full = completeSelection(p, sel);
  return optionsOf(p)
    .filter((o) => o.id !== "initial" || sel.initial)
    .map((o) => {
      const label = o.values.find((v) => v.id === full[o.id])!.label;
      return o.id === "initial" ? `Letter ${label}` : label;
    })
    .join(", ");
}

// --- Refs: one short string per variant, used in cookies and share links -----
// "aurelia" is the default variant; "aurelia~silver~petite" names what differs. A letter has no
// default: "cordelia-initial~A" is a chosen A, "cordelia-initial" still waits for its letter.

export interface Item {
  ref: string;
  product: Product;
  sel: Selection;
  price: number;
  available: boolean;
}

/** The choices worth naming: what differs from the default, and every letter that was chosen. */
function named(p: Product, sel: Selection): [OptionId, string][] {
  const full = completeSelection(p, sel), defaults = completeSelection(p);
  return optionsOf(p).filter((o) => (o.id === "initial" ? sel.initial === full.initial : full[o.id] !== defaults[o.id])).map((o) => [o.id, full[o.id]!]);
}
export const makeRef = (p: Product, sel: Selection = {}): string => [p.slug, ...named(p, sel).map(([, v]) => v)].join("~");
/** Nobody has said which letter to engrave yet, so the piece cannot go into a bag. */
export const needsLetter = ({ product, sel }: Pick<Item, "product" | "sel">): boolean => !!product.options.initial && !sel.initial;

/** Null for unknown products. Unknown option values fall back to the default; an unnamed letter stays open. */
export function parseRef(ref: unknown): Item | null {
  if (typeof ref !== "string") return null;
  const [slug, ...values] = ref.split("~");
  const product = BY_SLUG.get(slug);
  if (!product) return null;
  const sel: Selection = {};
  for (const o of optionsOf(product)) {
    const hit = values.find((v) => o.values.some((x) => x.id === v));
    if (hit) sel[o.id] = hit;
  }
  const full = completeSelection(product, sel);
  if (needsLetter({ product, sel })) delete full.initial;
  return { ref: makeRef(product, full), product, sel: full, price: priceOf(product, full), available: isAvailable(product, full) };
}

export function selectionFromParams(p: Product, params: Record<string, string | string[] | undefined>): Selection {
  return completeSelection(
    p,
    Object.fromEntries(OPTION_ORDER.flatMap((id) => (typeof params[id] === "string" ? [[id, params[id]]] : []))),
  );
}

export function productHref(p: Product, sel: Selection = {}): string {
  const q = new URLSearchParams(named(p, sel));
  return `/product/${p.slug}${q.size ? `?${q}` : ""}`;
}

// --- Words and beads for a variant --------------------------------------------

export function metalOf(sel: Selection): BeadId {
  return (sel.finish as BeadId) ?? "yellow";
}
const fill = (text: string, sel: Selection) => text.replaceAll("{metal}", BEADS[metalOf(sel)].label);
export const materialOf = (p: Product, sel: Selection = {}) => fill(p.material, completeSelection(p, sel));
export const descriptionOf = (p: Product, sel: Selection = {}) => fill(p.description, completeSelection(p, sel));

/** Everything a renderer needs to draw one variant. */
export interface Look {
  name: string;
  category: Category;
  beads: Bead[];
  size: number;
  metal: Bead;
  disc: boolean;
  drop: boolean;
  letter?: string;
}
export function lookOf(p: Product, sel: Selection = {}): Look {
  const full = completeSelection(p, sel);
  const metal = BEADS[metalOf(full)];
  return {
    name: p.name,
    category: p.category,
    beads: p.strand.pattern.map((b) => (b === "metal" ? metal : BEADS[b as BeadId])),
    size: p.strand.size,
    metal,
    disc: p.strand.shape === "disc",
    drop: !!p.strand.drop,
    letter: full.initial,
  };
}

// --- Stacks -------------------------------------------------------------------

/** As many strands as the stage can hold (ROWS in components/mandrel/engine.ts). */
export const MAX_STACK = 7;
export const STACKABLE = PRODUCTS.filter((p) => p.category === "bracelets");

/** Keep only known bracelets, cap length. Order (and repeats) are the visitor's. */
export function sanitizeStack(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .map(parseRef)
    .filter((i): i is Item => i?.product.category === "bracelets")
    .slice(0, MAX_STACK)
    .map((i) => i.ref);
}

export function parseItemsParam(raw: string | string[] | undefined): string[] | null {
  if (raw === undefined) return null;
  const s = Array.isArray(raw) ? raw.join(",") : raw;
  return sanitizeStack(s.split(",").map((x) => x.trim()).filter(Boolean));
}

export function formatPrice(n: number): string {
  return `$${n.toLocaleString("en-US")}`;
}
