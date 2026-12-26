import { BEAD_IDS, BEADS, COLOURS, FAMILIES, isMetal, type BeadId } from "./beads";
import { OPTIONS } from "./options";
import { CATEGORIES, CATEGORY_IDS, descriptionOf, isAvailable, materialOf, optionsOf, type Product, type Selection } from "./catalog";
import { offerOf } from "./offer";
import { sizeOfWrist, wristOfSize } from "./wrist";

/** The view lives in the address (?metal=silver&stone=pearl&sort=price-asc), so it can be shared.
 *  Inside a group one match is enough; every group in use has to match. */
export type FacetId = "metal" | "stone" | "type" | "size" | "bead" | "price";
export interface FacetValue { id: string; label: string }
interface Facet { id: FacetId; label: string; values: FacetValue[]; /** The values this piece has in the view, as its card would show it. */ of: (p: Product, view: View) => string[] }

export interface Query {
  q: string;
  sort: SortId;
  /** Shopping for somebody else: the visitor's own wrist does not count. */
  gift: boolean;
  chosen: Partial<Record<FacetId, string[]>>;
}
export const EMPTY: Query = { q: "", sort: "featured", gift: false, chosen: {} };

/** What decides how a card looks: the metals chosen, and the wrist it is priced for. */
export interface View { metals: string[]; wrist: number | null }
export function viewOf(query: Query, saved: number | null): View {
  const sizes = query.chosen.size ?? [];
  const wrist = query.gift ? null : sizes.length !== 1 ? saved : saved !== null && sizeOfWrist(saved).id === sizes[0] ? saved : wristOfSize(sizes[0]);
  return { metals: query.chosen.metal ?? [], wrist };
}
/** The first chosen metal a piece is made in; otherwise its own default. */
export function shownIn(p: Product, metals: string[]): Selection {
  const made = optionsOf(p).find((o) => o.id === "finish")?.values.map((v) => v.id) ?? [];
  const finish = metals.find((m) => made.includes(m)) ?? made[0];
  return finish ? { finish } : {};
}
/** Exactly what the card says. Sorting and the price filter use it too, so they never disagree with it. */
export const offerIn = (p: Product, view: View) => offerOf(p, shownIn(p, view.metals), view.wrist);

const PRICE_BANDS = [
  { id: "under-50", label: "Under $50", min: 0, max: 50 },
  { id: "50-75", label: "$50 to $75", min: 50, max: 75 },
  { id: "75-100", label: "$75 to $100", min: 75, max: 100 },
  { id: "over-100", label: "$100 and over", min: 100, max: Infinity },
];

/** Beads a piece can be strung from, with "metal" expanded to the finishes on offer. */
function beadsOf(p: Product): BeadId[] {
  const made = (optionsOf(p).find((o) => o.id === "finish")?.values.map((v) => v.id) ?? []) as BeadId[];
  return [...new Set([...made, ...p.strand.pattern.flatMap((t) => (t !== "metal" ? [t as BeadId] : made.length ? [] : ["yellow" as const]))])];
}
const beadValues = (ids: BeadId[]) => ids.map((id) => ({ id, label: BEADS[id].name }));

export const FACETS: Facet[] = [
  { id: "metal", label: "Metal", values: beadValues(BEAD_IDS.filter(isMetal)), of: beadsOf },
  { id: "stone", label: "Pearl and stone", values: beadValues(BEAD_IDS.filter((b) => !isMetal(b))), of: beadsOf },
  { id: "type", label: "Type", values: CATEGORY_IDS.map((id) => ({ id, label: CATEGORIES[id].label })), of: (p) => [p.category] },
  {
    id: "size", label: "Wrist size",
    values: OPTIONS.size.values.map((v) => ({ id: v.id, label: `${v.label}, ${v.hint}` })),
    of: (p, { metals }) => (optionsOf(p).find((o) => o.id === "size")?.values ?? []).map((v) => v.id).filter((size) => isAvailable(p, { ...shownIn(p, metals), size })),
  },
  {
    id: "bead", label: "Bead size",
    values: [{ id: "fine", label: "Fine, 2 to 3 mm" }, { id: "medium", label: "Medium, 4 mm" }, { id: "bold", label: "Bold, 5 mm and up" }],
    of: (p) => [p.strand.size <= 3 ? "fine" : p.strand.size < 5 ? "medium" : "bold"],
  },
  {
    id: "price", label: "Price",
    values: PRICE_BANDS,
    of: (p, view) => {
      const { price } = offerIn(p, view);
      return PRICE_BANDS.filter((b) => price >= b.min && price < b.max).map((b) => b.id);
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

// Links from before the bead tray named a material family and a colour. They are still read, never written.
const OLD = {
  material: (id: string) => BEAD_IDS.filter((b) => BEADS[b].family === id),
  colour: (id: string) => BEAD_IDS.filter((b) => BEADS[b].colour === id),
};
const listOf = (params: URLSearchParams, key: string) => (params.get(key) ?? "").split(",").filter(Boolean);

export function parseQuery(params: URLSearchParams): Query {
  const chosen: Query["chosen"] = {};
  const old = (["material", "colour"] as const).map((key) => new Set(listOf(params, key).flatMap(OLD[key])));
  for (const f of FACETS) {
    let ids = [...new Set(listOf(params, f.id))].filter((id) => f.values.some((v) => v.id === id));
    if (!ids.length && (f.id === "metal" || f.id === "stone")) {
      const named = old.map((set) => f.values.map((v) => v.id).filter((id) => set.has(id as BeadId))).filter((x) => x.length);
      const both = (named[0] ?? []).filter((id) => named.every((n) => n.includes(id)));
      ids = both.length ? both : named.flat();
    }
    if (ids.length) chosen[f.id] = ids;
  }
  const sort = SORTS.find((s) => s.id === params.get("sort"))?.id ?? "featured";
  return { q: (params.get("q") ?? "").slice(0, 60).trim(), sort, gift: params.get("for") === "gift", chosen };
}

export function queryString({ q, sort, gift, chosen }: Query): string {
  const parts: string[] = [];
  if (gift) parts.push("for=gift");
  if (q) parts.push(`q=${encodeURIComponent(q)}`);
  for (const f of FACETS) if (chosen[f.id]?.length) parts.push(`${f.id}=${chosen[f.id]!.join(",")}`);
  if (sort !== "featured") parts.push(`sort=${sort}`);
  return parts.length ? `?${parts.join("&")}` : "";
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function haystack(p: Product): string {
  const beads = beadsOf(p).map((id) => BEADS[id]);
  return fold([p.name, CATEGORIES[p.category].label, materialOf(p), ...beads.flatMap((b) => [b.name, b.label, FAMILIES[b.family], COLOURS[b.colour].label])].join(" "));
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

/** Made of nothing but this metal: these lead when a metal is chosen, pieces with a few metal beads follow. */
const allMetal = (p: Product) => p.strand.pattern.every((b) => b === "metal");

export function applyQuery(list: Product[], query: Query, saved: number | null): Product[] {
  const { q, sort, chosen } = query, view = viewOf(query, saved);
  const found = searchProducts(q, list).filter((p) => FACETS.every((f) => !chosen[f.id]?.length || f.of(p, view).some((v) => chosen[f.id]!.includes(v))));
  // What cannot be bought at all has no price to compare, so it comes after everything that has.
  const byPrice = (way: 1 | -1) => (a: Product, b: Product) => {
    const x = offerIn(a, view), y = offerIn(b, view);
    return Number(x.soldOut) - Number(y.soldOut) || way * (x.price - y.price);
  };
  switch (sort) {
    case "newest": return found.sort((a, b) => b.addedOn.localeCompare(a.addedOn));
    case "price-asc": return found.sort(byPrice(1));
    case "price-desc": return found.sort(byPrice(-1));
    case "name": return found.sort((a, b) => a.name.localeCompare(b.name));
    default: return chosen.metal?.length && !q ? found.sort((a, b) => Number(allMetal(b)) - Number(allMetal(a))) : found;
  }
}

/** How many pieces each value alone would give, with the other groups still applied. Counted by
 *  asking for that very view, so a number is always true. Values nothing in this list has are left out. */
export function facetCounts(list: Product[], query: Query, saved: number | null) {
  const count = (base: Query, f: FacetId, v: string) => applyQuery(list, { ...base, sort: "featured", chosen: { ...base.chosen, [f]: [v] } }, saved).length;
  return FACETS.map((f) => ({
    id: f.id, label: f.label,
    values: f.values.filter((v) => count({ ...EMPTY, gift: query.gift }, f.id, v.id)).map((v) => ({ ...v, count: count(query, f.id, v.id) })),
  }));
}
