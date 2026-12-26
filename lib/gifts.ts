import type { Bundle } from "./bundles";
import { itemsOf, totalOf } from "./bundles";
import { SIZE_CHART } from "./options";
import { sizePiece } from "./offer";
import { wristOfSize, type SizeId } from "./wrist";

/** Gift guide: who it is for, the bracelet that lies on the card, and four pieces to show. */
export const RECIPIENTS = [
  { id: "mother", title: "For your mother", line: "Pearl first, and something she can wear every day.", lead: "marisol", picks: ["marisol", "marisol-choker", "aurelia", "perla-drops"] },
  { id: "partner", title: "For your partner", line: "A little more presence, for evenings out.", lead: "solenne", picks: ["solenne", "grenat", "aurelia-necklace", "noir-onyx"] },
  // Not Cordelia Initial on the card: its picture always says A.
  { id: "friend", title: "For a best friend", line: "Her letter, or the colour she always wears.", lead: "celeste-lapis", picks: ["cordelia-initial", "rose-quartz", "celeste-lapis", "duet"] },
  { id: "bridesmaids", title: "For bridesmaids", line: "Soft tones that suit every dress in the line.", lead: "rose-quartz", picks: ["rose-quartz", "luna-moonstone", "verde-jade", "aurelia-hoops"] },
] as const;
export type RecipientId = (typeof RECIPIENTS)[number]["id"];

/** Priced and sized for somebody else, whatever wrist the buyer has saved. */
export const BUDGETS = [
  { href: "/shop?for=gift&price=under-50", label: "Under $50" },
  { href: "/shop?for=gift&price=50-75", label: "$50 to $75" },
  { href: "/shop?for=gift&price=75-100", label: "$75 to $100" },
  { href: "/shop?for=gift&price=over-100", label: "$100 and over" },
];

// --- The address: who it is for, and her size. The buyer's own wrist is never read or changed here. ---

export interface GiftView { who: RecipientId; size: SizeId | null }
export const cleanWho = (raw: unknown): RecipientId | null => RECIPIENTS.find((r) => r.id === raw)?.id ?? null;
export const cleanSize = (raw: unknown): SizeId | null => SIZE_CHART.find((s) => s.id === raw)?.id ?? null;
export const parseGiftView = (q: URLSearchParams): GiftView => ({ who: cleanWho(q.get("who")) ?? RECIPIENTS[0].id, size: cleanSize(q.get("size")) });
export const giftHref = ({ who, size }: GiftView) => `/gifts?who=${who}${size ? `&size=${size}` : ""}`;

// --- Gift sets --------------------------------------------------------------------

/** A set in one size asks for hers. One that is made of two sizes on purpose keeps them. */
export const asksSize = (b: Bundle) => new Set(itemsOf(b.pieces).flatMap((i) => (i.product.options.size ? [i.sel.size] : []))).size === 1;
export const setHref = (b: Bundle, size: SizeId | null) => `/gifts/${b.slug}${size && asksSize(b) ? `?size=${size}` : ""}`;
/** The price of a set in a size; without one the lowest, and whether another size costs more. */
export function setPrice(b: Bundle, size: SizeId | null): { price: number; from: boolean } {
  if (!asksSize(b)) return { price: totalOf(b.pieces), from: false };
  const inSize = (id: SizeId) => totalOf(b.pieces.map((r) => sizePiece(r, wristOfSize(id)).ref));
  if (size) return { price: inSize(size), from: false };
  const all = SIZE_CHART.map((s) => inSize(s.id)), price = Math.min(...all);
  return { price, from: Math.max(...all) > price };
}
