"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { describeSelection, MAX_STACK, needsLetter, parseRef, sanitizeStack } from "@/lib/catalog";
import { cleanWrist } from "@/lib/wrist";
import {
  cleanCart, cleanGift, COOKIES, decodeCart, decodeGift, decodeStack, decodeWishlist, encode, encodeCart, encodeOrder, MAX_AGE,
  MAX_QTY, type CartLine, type Gift, type Order, type ShopState,
} from "@/lib/shop-state";

interface Shop extends ShopState {
  /** Adds pieces to the bag at once and says so, then opens it: straight away, or once `after`
   *  (an animation) is over. `quiet` leaves it closed, for a page where several pieces are picked
   *  in a row. A piece whose letter nobody has chosen is not added. Returns how many could be. */
  addToCart: (refs: string[], how?: { after?: () => Promise<void>; quiet?: boolean }) => number;
  /** What was put in since the bag was last closed, newest first: it leads the open bag. */
  added: string[];
  setQty: (ref: string, qty: number) => void;
  /** Another size, metal or letter in the same place. It joins a line that is already the same. */
  replaceLine: (ref: string, nextRef: string) => void;
  /** Puts a removed line back where it was. */
  restoreLine: (line: CartLine, index: number) => void;
  setGift: (gift: Gift) => void;
  setStack: (refs: string[]) => void;
  /** All of them, or, when they do not all fit, none: then it returns false. */
  addToStack: (refs: string[]) => boolean;
  toggleWish: (slug: string) => void;
  /** Remembers the wrist, in eighths of an inch. */
  setWrist: (eighths: number) => void;
  /** Lets every part of the page know the wrist now, before a page opens that starts from it. */
  settleWrist: () => void;
  /** Saves the demo order in this browser and empties the cart. */
  placeDemoOrder: (order: Order) => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  announce: (message: string) => void;
}

const Ctx = createContext<Shop | null>(null);
export function useShop(): Shop {
  const v = useContext(Ctx);
  if (!v) throw new Error("useShop needs <ShopProvider>");
  return v;
}

function cookie(name: string): string | undefined {
  return document.cookie.split("; ").find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);
}
/** Written at once, so a reload a millisecond after a click still sees it. */
function save(name: string, value: string) {
  document.cookie = `${name}=${value}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax`;
}
/** Read before every change, so two open tabs never overwrite each other. */
const saved = {
  cart: () => decodeCart(cookie(COOKIES.cart)),
  stack: () => decodeStack(cookie(COOKIES.stack)),
  wishlist: () => decodeWishlist(cookie(COOKIES.wishlist)),
  gift: () => decodeGift(cookie(COOKIES.gift)),
  wrist: () => cleanWrist(cookie(COOKIES.wrist)),
};

export function ShopProvider({ initial, children }: { initial: ShopState; children: React.ReactNode }) {
  const [state, setState] = useState(initial);
  const [cartOpen, setOpen] = useState(false), [added, setAdded] = useState<string[]>([]);
  const isOpen = useRef(false);
  const setCartOpen = useCallback((open: boolean) => {
    isOpen.current = open;
    setOpen(open);
    if (!open) setAdded([]);
  }, []);
  const [message, setMessage] = useState("");

  // Another tab, or the back button, may have changed things meanwhile.
  useEffect(() => {
    const sync = () => setState({ cart: saved.cart(), stack: saved.stack(), wishlist: saved.wishlist(), gift: saved.gift(), wrist: saved.wrist() });
    window.addEventListener("focus", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("focus", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);

  const announce = useCallback((m: string) => {
    setMessage("");
    requestAnimationFrame(() => setMessage(m));
  }, []);

  const settle = useRef<ReturnType<typeof setTimeout>>(undefined), pending = useRef<() => void>(undefined);
  const actions = useMemo((): Pick<Shop, "setStack" | "addToCart" | "setQty" | "replaceLine" | "restoreLine" | "setGift" | "addToStack" | "toggleWish" | "setWrist" | "settleWrist" | "placeDemoOrder"> => {
    const setCart = (cart: ShopState["cart"]) => {
      const clean = cleanCart(cart);
      save(COOKIES.cart, encodeCart(clean));
      setState((s) => ({ ...s, cart: clean }));
    };
    const setStack = (refs: string[]) => {
      const stack = sanitizeStack(refs);
      save(COOKIES.stack, encode(stack));
      setState((s) => ({ ...s, stack }));
    };
    return {
      setStack,
      addToCart(refs, { after, quiet } = {}) {
        const ok = refs.filter((r) => { const item = parseRef(r); return item?.available && !needsLetter(item); });
        if (!ok.length) return 0;
        setCart([...saved.cart(), ...ok.map((ref) => ({ ref, qty: 1 }))]);
        announce(ok.length === 1 ? `${parseRef(ok[0])!.product.name} added to your bag` : `${ok.length} pieces added to your bag`);
        if (!quiet || isOpen.current) setAdded((old) => [...ok, ...old]);
        if (quiet) return ok.length;
        if (after) void after().finally(() => setCartOpen(true));
        else setCartOpen(true);
        return ok.length;
      },
      setQty(ref: string, qty: number) {
        setCart(saved.cart().map((l) => (l.ref === ref ? { ref, qty } : l)));
        const name = parseRef(ref)?.product.name;
        announce(qty > 0 ? `${name}, quantity ${qty}` : `${name} removed from your bag`);
      },
      replaceLine(ref: string, nextRef: string) {
        const next = parseRef(nextRef), cart = saved.cart(), line = cart.find((l) => l.ref === ref);
        if (!next?.available || !line || next.ref === ref) return;
        const twin = cart.find((l) => l.ref === next.ref), qty = Math.min(MAX_QTY, line.qty + (twin?.qty ?? 0));
        setCart(cart.map((l) => (l === line ? { ref: next.ref, qty: l.qty } : l)));
        setAdded((old) => old.map((r) => (r === ref ? next.ref : r)));
        const about = [next.product.name, describeSelection(next.product, next.sel)].filter(Boolean).join(", ");
        announce(twin ? `${about} was already in your bag. Now one line, quantity ${qty}` : `Changed to ${about}`);
      },
      restoreLine(line: CartLine, index: number) {
        const cart = saved.cart();
        setCart([...cart.slice(0, index), line, ...cart.slice(index)]);
        announce(`${parseRef(line.ref)?.product.name} put back`);
      },
      setGift(next: Gift) {
        const gift = cleanGift(next);
        save(COOKIES.gift, encode(gift));
        setState((s) => ({ ...s, gift }));
      },
      addToStack(refs: string[]) {
        const cur = saved.stack();
        if (cur.length + refs.length > MAX_STACK) return false;
        setStack([...cur, ...refs]);
        return true;
      },
      toggleWish(slug: string) {
        const cur = saved.wishlist();
        const has = cur.includes(slug);
        const wishlist = has ? cur.filter((s) => s !== slug) : [...cur, slug];
        save(COOKIES.wishlist, encode(wishlist));
        setState((s) => ({ ...s, wishlist }));
        announce(`${parseRef(slug)?.product.name} ${has ? "removed from" : "saved to"} your wishlist`);
      },
      setWrist(eighths: number) {
        const wrist = cleanWrist(eighths);
        if (wrist === null) return;
        save(COOKIES.wrist, String(wrist));
        // The rest of the page follows once the slider rests, so a drag stays smooth.
        clearTimeout(settle.current);
        pending.current = () => { pending.current = undefined; setState((s) => (s.wrist === wrist ? s : { ...s, wrist })); };
        settle.current = setTimeout(() => pending.current?.(), 160);
      },
      settleWrist: () => pending.current?.(),
      placeDemoOrder(order: Order) {
        save(COOKIES.order, encodeOrder(order));
        setCart([]);
        save(COOKIES.gift, encode({ wrap: false, note: "" }));
        setState((s) => ({ ...s, gift: { wrap: false, note: "" } }));
      },
    };
  }, [announce, setCartOpen]);

  const value = useMemo(() => ({ ...state, ...actions, added, cartOpen, setCartOpen, announce }), [state, actions, added, cartOpen, setCartOpen, announce]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <p role="status" aria-live="polite" className="sr-only">{message}</p>
    </Ctx.Provider>
  );
}
