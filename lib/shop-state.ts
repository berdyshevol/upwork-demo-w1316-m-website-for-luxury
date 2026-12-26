import { getProduct, parseRef, sanitizeStack, type Item } from "./catalog";
import { POLICY, shippingCost, type ShippingId } from "./site";

// Visitor state (ADR 0001): it lives in the visitor's own cookies and in share links, never in
// server memory. Shared by the server (lib/store.ts, proxy.ts) and the browser (shop provider).
// Only short refs are stored; names and prices always come from the catalogue.
export const COOKIES = {
  stack: "eleve-stack",
  cart: "eleve-cart",
  wishlist: "eleve-wishlist",
  gift: "eleve-gift",
  order: "eleve-order",
  wrist: "eleve-wrist",
  opened: "eleve-opened",
} as const;
export const MAX_AGE = 60 * 60 * 24 * 30;

export const MAX_LINES = 30;
export const MAX_QTY = 10;

export interface CartLine { ref: string; qty: number }
export interface Gift { wrap: boolean; note: string }
export interface Order { id: string; lines: CartLine[]; shipping: ShippingId; gift: Gift }

export interface ShopState {
  cart: CartLine[];
  stack: string[];
  wishlist: string[];
  gift: Gift;
  /** The visitor's wrist in eighths of an inch; null until they have set it. */
  wrist: number | null;
}

const json = (raw: string | undefined): unknown => {
  if (!raw) return null;
  // Next hands the server a decoded value; document.cookie gives the browser the encoded one.
  for (const read of [() => raw, () => decodeURIComponent(raw)]) {
    try {
      return JSON.parse(read());
    } catch {}
  }
  return null; // tampered or truncated: start fresh
};
export const encode = (v: unknown) => encodeURIComponent(JSON.stringify(v));

/** Cart cookie: "aurelia~silver*2,marisol". Compact, so 30 lines stay far below 4 KB. */
export const encodeCart = (lines: CartLine[]) => lines.map((l) => (l.qty > 1 ? `${l.ref}*${l.qty}` : l.ref)).join(",");
export function decodeCart(raw: string | undefined): CartLine[] {
  let text = raw ?? "";
  try {
    text = decodeURIComponent(text);
  } catch {}
  return cleanCart(text.split(",").map((part) => {
    const [ref, qty] = part.split("*");
    return { ref, qty: qty === undefined ? 1 : Number(qty) };
  }));
}

/** Known, available pieces only; one line per variant; sensible quantities. */
export function cleanCart(lines: CartLine[]): CartLine[] {
  const out = new Map<string, number>();
  for (const { ref, qty } of lines) {
    const item = parseRef(ref);
    const n = Math.floor(qty);
    if (!item?.available || !(n > 0)) continue;
    if (!out.has(item.ref) && out.size >= MAX_LINES) continue;
    out.set(item.ref, Math.min(MAX_QTY, (out.get(item.ref) ?? 0) + n));
  }
  return [...out].map(([ref, qty]) => ({ ref, qty }));
}

export const decodeStack = (raw: string | undefined) => sanitizeStack(json(raw));

export function decodeWishlist(raw: string | undefined): string[] {
  const v = json(raw);
  return Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === "string" && !!getProduct(s)))] : [];
}

export function cleanGift(v: unknown): Gift {
  const g = (v ?? {}) as Partial<Gift>;
  return { wrap: g.wrap === true, note: typeof g.note === "string" ? [...g.note].slice(0, POLICY.noteMax).join("") : "" };
}
export const decodeGift = (raw: string | undefined) => cleanGift(json(raw));

export function decodeOrder(raw: string | undefined): Order | null {
  const v = json(raw) as { id?: unknown; cart?: unknown; shipping?: unknown; gift?: unknown } | null;
  if (!v || typeof v.id !== "string" || typeof v.cart !== "string") return null;
  const lines = decodeCart(v.cart);
  if (!lines.length) return null;
  return { id: v.id.slice(0, 20), lines, shipping: v.shipping === "express" ? "express" : "standard", gift: cleanGift(v.gift) };
}
export const encodeOrder = (o: Order) => encode({ id: o.id, cart: encodeCart(o.lines), shipping: o.shipping, gift: o.gift });

export interface CartItem extends Item { qty: number }
export const cartItems = (lines: CartLine[]): CartItem[] =>
  lines.flatMap((l) => {
    const item = parseRef(l.ref);
    return item ? [{ ...item, qty: l.qty }] : [];
  });

export function cartTotals(lines: CartLine[], shipping: ShippingId = "standard") {
  const items = cartItems(lines);
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const delivery = items.length ? shippingCost(shipping, subtotal) : 0;
  return {
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    subtotal,
    delivery,
    total: subtotal + delivery,
    toFreeShipping: Math.max(0, POLICY.freeShippingFrom - subtotal),
  };
}

/** A few matching pieces that are not in the cart yet. */
export function suggestionsFor(lines: CartLine[], count = 2): string[] {
  const inCart = new Set(cartItems(lines).map((i) => i.product.slug));
  const votes = new Map<string, number>();
  for (const i of cartItems(lines))
    for (const slug of i.product.pairsWith)
      if (!inCart.has(slug) && parseRef(slug)?.available) votes.set(slug, (votes.get(slug) ?? 0) + 1);
  return [...votes].sort((a, b) => b[1] - a[1]).slice(0, count).map(([slug]) => slug);
}
