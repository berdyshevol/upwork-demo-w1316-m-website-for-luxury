import { BEADS, COLOURS, FAMILIES, type ColourId, type Family } from "./beads";
import { OPTIONS } from "./options";
import { CATEGORIES, CATEGORY_IDS, descriptionOf, materialOf, optionsOf, priceRange, type Product, type Selection } from "./catalog";

/** Filters live in the URL (?material=pearl,stone&sort=price-asc), so a view can be shared. */
export type FacetId = "type" | "material" | "colour" | "size" | "bead" | "price";
export interface FacetValue { id: string; label: string; hex?: string }
interface Facet { id: FacetId; label: string; values: FacetValue[]; of: (p: Product) => string[] }

const PRICE_BANDS = [
  { id: "under-50", label: "Under $50", min: 0, max: 50 },
  { id: "50-75", label: "$50 to $75", min: 50, max: 75 },
  { id: "75-100", label: "$75 to $100", min: 75, max: 100 },
  { id: "over-100", label: "$100 and over", min: 100, max: Infinity },
];

/** Bead ids actually used, with "metal" expanded to the finishes on offer. */
function beadsUsed(p: Product, minShare = 0) {
  const finishes = optionsOf(p).find((o) => o.id === "finish")?.values.map((v) => v.id) ?? ["yellow"];
  return [...new Set(p.strand.pattern)]
    .filter((t) => p.strand.pattern.filter((x) => x === t).length / p.strand.pattern.length >= minShare)
    .flatMap((t) => (t === "metal" ? finishes : [t]))
    .map((id) => BEADS[id as keyof typeof BEADS]);
}

export const FACETS: Facet[] = [
  { id: "type", label: "Type", values: CATEGORY_IDS.map((id) => ({ id, label: CATEGORIES[id].label })), of: (p) => [p.category] },
  {
    id: "material", label: "Material",
    values: (Object.keys(FAMILIES) as Family[]).map((id) => ({ id, label: FAMILIES[id] })),
    of: (p) => beadsUsed(p).map((b) => b.family),
  },
  {
    id: "colour", label: "Colour",
    values: (Object.keys(COLOURS) as ColourId[]).map((id) => ({ id, ...COLOURS[id] })),
    of: (p) => beadsUsed(p, 0.3).map((b) => b.colour),
  },
  {
    id: "size", label: "Wrist size",
    values: OPTIONS.size.values.map((v) => ({ id: v.id, label: `${v.label}, ${v.hint}` })),
    of: (p) => (p.soldOut === true ? [] : optionsOf(p).find((o) => o.id === "size")?.values.map((v) => v.id) ?? []),
  },
  {
    id: "bead", label: "Bead",
    values: [{ id: "fine", label: "Fine, 2 to 3mm" }, { id: "medium", label: "Medium, 4mm" }, { id: "bold", label: "Bold, 5mm and up" }],
    of: (p) => [p.strand.size <= 3 ? "fine" : p.strand.size < 5 ? "medium" : "bold"],
  },
  {
    id: "price", label: "Price",
    values: PRICE_BANDS,
    of: (p) => {
      const { min } = priceRange(p);
      return PRICE_BANDS.filter((b) => min >= b.min && min < b.max).map((b) => b.id);
    },
  },
];

export const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price, low to high" },
  { id: "price-desc", label: "Price, high to low" },
  { id: "name", label: "Name, A to Z" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];

export interface Query {
  q: string;
  sort: SortId;
  chosen: Partial<Record<FacetId, string[]>>;
}

export function parseQuery(params: URLSearchParams): Query {
  const chosen: Query["chosen"] = {};
  for (const f of FACETS) {
    const ids = (params.get(f.id) ?? "").split(",").filter((id) => f.values.some((v) => v.id === id));
    if (ids.length) chosen[f.id] = ids;
  }
  const sort = SORTS.find((s) => s.id === params.get("sort"))?.id ?? "featured";
  return { q: (params.get("q") ?? "").slice(0, 60).trim(), sort, chosen };
}

export function queryString({ q, sort, chosen }: Query): string {
  const parts: string[] = [];
  if (q) parts.push(`q=${encodeURIComponent(q)}`);
  for (const f of FACETS) if (chosen[f.id]?.length) parts.push(`${f.id}=${chosen[f.id]!.join(",")}`);
  if (sort !== "featured") parts.push(`sort=${sort}`);
  return parts.length ? `?${parts.join("&")}` : "";
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function haystack(p: Product): string {
  const beads = beadsUsed(p);
  return fold(
    [p.name, CATEGORIES[p.category].label, materialOf(p), ...beads.flatMap((b) => [b.label, FAMILIES[b.family], COLOURS[b.colour].label])].join(" "),
  );
}

/** Every word must appear. Name matches come first, then materials, then the description. */
export function searchProducts(q: string, list: Product[]): Product[] {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  const score = (p: Product) => {
    const all = (text: string) => words.every((w) => text.includes(w) || (w.length > 3 && w.endsWith("s") && text.includes(w.slice(0, -1))));
    if (all(fold(p.name))) return 3;
    const h = haystack(p);
    return all(h) ? 2 : all(`${h} ${fold(descriptionOf(p))}`) ? 1 : 0;
  };
  return list
    .map((p) => ({ p, s: score(p) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.p);
}

function matches(p: Product, chosen: Query["chosen"], skip?: FacetId): boolean {
  return FACETS.every((f) => {
    const want = chosen[f.id];
    return f.id === skip || !want?.length || f.of(p).some((v) => want.includes(v));
  });
}

export function applyQuery(list: Product[], { q, sort, chosen }: Query): Product[] {
  const found = searchProducts(q, list).filter((p) => matches(p, chosen));
  const from = (p: Product) => priceRange(p).min;
  switch (sort) {
    case "newest": return found.sort((a, b) => b.addedOn.localeCompare(a.addedOn));
    case "price-asc": return found.sort((a, b) => from(a) - from(b));
    case "price-desc": return found.sort((a, b) => from(b) - from(a));
    case "name": return found.sort((a, b) => a.name.localeCompare(b.name));
    default: return found;
  }
}

/** How many pieces each value would give, with the other filters still applied.
 *  Facets that cannot narrow this list (one value or none) are left out. */
export function facetCounts(list: Product[], query: Query) {
  const base = searchProducts(query.q, list);
  return FACETS.map((f) => {
    const pool = base.filter((p) => matches(p, query.chosen, f.id));
    const values = f.values
      .filter((v) => list.some((p) => f.of(p).includes(v.id)))
      .map((v) => ({ ...v, count: pool.filter((p) => f.of(p).includes(v.id)).length }));
    return { id: f.id, label: f.label, values };
  }).filter((f) => f.values.length > 1);
}

/** If only one metal is being filtered for, show cards in that metal. */
export function finishFor(chosen: Query["chosen"]): Selection {
  const c = chosen.colour ?? [];
  if (c.length === 1 && c[0] === "rose") return { finish: "rose" };
  const m = chosen.material ?? [];
  const silver = (c.length === 1 && c[0] === "silver") || (m.includes("silver") && !m.includes("gold"));
  return silver ? { finish: "silver" } : {};
}
