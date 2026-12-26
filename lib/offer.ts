import { isAvailable, makeRef, parseRef, priceOf, priceRange, type Product, type Selection } from "./catalog";
import { fitFor, inSize } from "./wrist";

/** What a shop window can say about a design: with a saved wrist the price of that size,
 *  without one the lowest price. Cards and the loose strands both speak from here. */
export interface Offer {
  /** The piece in the visitor's size, when there is one. */
  sel: Selection;
  price: number;
  /** Other choices cost more, so the price is said with "from". */
  from: boolean;
  /** "Your size, Classic", "Not made in Extended"; empty when no wrist is saved. */
  size: string;
  soldOut: boolean;
  canAdd: boolean;
  /** The size is settled by the wrist. */
  sized: boolean;
  /** `size` is worth saying even where the page has already named the wrist: a loose fit, or none. */
  odd: boolean;
}
/** `own`: the wrist is the visitor's. For somebody else's the size is named, but never called "your size". */
export function offerOf(p: Product, sel: Selection, wrist: number | null, own = true): Offer {
  const fit = wrist !== null && p.options.size ? fitFor(p, wrist) : null, mine = inSize(p, sel, wrist);
  const { min, max } = priceRange(p, sel.finish ? { finish: sel.finish } : {});
  const soldOut = p.soldOut === true, inStock = isAvailable(p, mine);
  return {
    sel: mine, soldOut, sized: !!fit, odd: !!fit && !soldOut && (fit.size === null || fit.loose || !inStock),
    price: fit ? priceOf(p, mine) : min,
    from: !fit && min !== max,
    canAdd: fit ? fit.size !== null && inStock : !soldOut,
    size: !fit || soldOut ? "" : fit.size === null ? `Not made in ${fit.wanted.label}` : !inStock ? `Sold out in ${fit.label}` : fit.loose ? `${fit.label}, a loose fit` : own ? `Your size, ${fit.label}` : fit.label,
  };
}

/** One piece of a set in the size a wrist asks for. A piece that is not made in it keeps its own
 *  size and says so: a size is never changed without a word. */
export interface SizedPiece {
  ref: string;
  /** The label of the size it is not made in. */
  missing?: string;
  /** Said beside the piece: a looser fit, or no fit at all. */
  note: string;
}
export function sizePiece(ref: string, wrist: number | null): SizedPiece {
  const item = parseRef(ref);
  if (!item || wrist === null || !item.product.options.size) return { ref, note: "" };
  const { product: p, sel } = item, fit = fitFor(p, wrist);
  if (fit.size === null) return { ref: item.ref, missing: fit.wanted.label, note: `${p.name} is not made in ${fit.wanted.label}.` };
  return { ref: makeRef(p, { ...sel, size: fit.size }), note: fit.note };
}

/** A whole set for a wrist: what can be bought, and a sentence about what cannot. */
export function setFor(refs: string[], wrist: number | null) {
  const pieces = refs.map((r) => sizePiece(r, wrist));
  const buy = pieces.filter((x) => !x.missing && parseRef(x.ref)?.available).map((x) => x.ref);
  const left = pieces.filter((x) => x.missing), names = [...new Set(left.map((x) => parseRef(x.ref)!.product.name))];
  const size = left[0]?.missing ?? "";
  const said = names.length ? `${names.join(" and ")} ${names.length > 1 ? "are" : "is"} not made in ${size}.` : "";
  return { pieces, buy, size, said };
}
/** "Add these 5 to bag", or "Add 2 of 3 to bag" when a piece has to stay behind. */
export const addLabel = (buy: number, all: number) => (buy < all ? `Add ${buy} of ${all} to bag` : `Add these ${all} to bag`);
