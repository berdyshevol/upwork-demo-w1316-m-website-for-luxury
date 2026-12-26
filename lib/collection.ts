import { BEADS, type BeadId } from "./beads";
import { CATEGORIES, CATEGORY_IDS, getProduct, type Category, type Product } from "./catalog";
import { applyQuery, FACETS, type FacetId, type Query } from "./filters";

// The words and the layout of the collection page. All of it follows from the products, so a new
// category or a fourth pair of earrings needs a line of data and nothing here.

export const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

/** The row of category links: only categories that have something in them. */
export const shopLinks = (all: Product[]) => [
  { href: "/shop", label: "All" },
  ...CATEGORY_IDS.filter((id) => all.some((p) => p.category === id)).map((id) => ({ href: `/shop/${id}`, label: CATEGORIES[id].label as string })),
];

export interface Section { id: Category; label: string; list: Product[]; /** Columns this section takes of six, and pieces side by side in it. */ span: number; across: number }
/** The whole shop at a glance, one section per category, each as wide as its pieces need. */
export const sectionsOf = (list: Product[]): Section[] =>
  CATEGORY_IDS.flatMap((id) => {
    const mine = list.filter((p) => p.category === id), one = CATEGORIES[id].span, span = Math.min(6, mine.length * one);
    return mine.length ? [{ id, label: CATEGORIES[id].label, list: mine, span, across: span / one }] : [];
  });

/** Too few to filter: such a page has no tray and no panel. */
export const isSmall = (list: Product[]) => list.length <= 3;

/** What goes with one or two pieces standing alone. */
export const goesWith = (shown: Product[]): Product[] =>
  [...new Set(shown.flatMap((p) => p.pairsWith))].filter((slug) => !shown.some((p) => p.slug === slug)).slice(0, 3).flatMap((slug) => getProduct(slug) ?? []);

const names = (ids: string[] = []) => ids.map((id) => BEADS[id as BeadId].name.toLowerCase()).join(" or ");
/** "with silver and lapis", or nothing. */
export function beadWords({ chosen: { metal = [], stone = [] } }: Query): string {
  const n = metal.length + stone.length;
  return !n ? "" : n > 2 ? "with the beads you chose" : `with ${[names(metal), names(stone)].filter(Boolean).join(" and ")}`;
}
const label = (facet: FacetId, id: string) => FACETS.find((f) => f.id === facet)!.values.find((v) => v.id === id)!.label;

/** "12 pieces with silver", "3 pieces for “pearl”". */
export const countWords = (query: Query) => [beadWords(query), query.q && `for “${query.q}”`].filter(Boolean).join(" ");

/** "Nothing with garnet under $50": the choice in its own words. */
export function nothingWords(query: Query): string {
  const { size = [], bead = [], price = [] } = query.chosen;
  const money = price.map((id) => label("price", id)).map((l) => (l.startsWith("Under") ? l.toLowerCase() : l.endsWith("over") ? `at ${l}` : `from ${l}`));
  return ["Nothing", beadWords(query), bead.length && `in ${bead.join(" or ")} beads`, size.length && `made in ${size.map((id) => label("size", id).split(",")[0]).join(" or ")}`, money.join(" or "), query.q && `for “${query.q}”`].filter(Boolean).join(" ");
}

const RELAX: [FacetId | "q", string][] = [
  ["price", "Remove the price limit"], ["bead", "Show every bead size"], ["size", "Show every wrist size"], ["stone", "Show every stone"], ["metal", "Show every metal"], ["type", "Look in all jewelry"], ["q", "Leave out the search"],
];
/** The one choice to give up that brings something back, with how much. */
export function wayBack(list: Product[], query: Query, saved: number | null) {
  for (const [what, words] of RELAX) {
    if (what === "q" ? !query.q : !query.chosen[what]?.length) continue;
    const next: Query = what === "q" ? { ...query, q: "" } : { ...query, chosen: { ...query.chosen, [what]: undefined } };
    const n = applyQuery(list, next, saved).length;
    if (n) return { next, words: `${words}, see ${pieces(n)}` };
  }
  return null;
}
