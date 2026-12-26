"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MAX_STACK, parseRef, sanitizeStack } from "@/lib/catalog";
import {
  cleanCart, cleanGift, COOKIES, decodeCart, decodeGift, decodeStack, decodeWishlist, encode, encodeCart, encodeOrder, MAX_AGE,
  type Gift, type Order, type ShopState,
} from "@/lib/shop-state";

interface Shop extends ShopState {
  /** Adds pieces to the cart and opens it. Returns how many could be added. */
  addToCart: (refs: string[], qty?: number) => number;
  setQty: (ref: string, qty: number) => void;
  setGift: (gift: Gift) => void;
  setStack: (refs: string[]) => void;
  /** False when the stack is full. */
  addToStack: (ref: string) => boolean;
  toggleWish: (slug: string) => void;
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
};

export function ShopProvider({ initial, children }: { initial: ShopState; children: React.ReactNode }) {
  const [state, setState] = useState(initial);
  const [cartOpen, setCartOpen] = useState(false);
  const [message, setMessage] = useState("");

  // Another tab, or the back button, may have changed things meanwhile.
  useEffect(() => {
    const sync = () => setState({ cart: saved.cart(), stack: saved.stack(), wishlist: saved.wishlist(), gift: saved.gift() });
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

  const actions = useMemo(() => {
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
      addToCart(refs: string[], qty = 1) {
        const ok = refs.filter((r) => parseRef(r)?.available);
        if (!ok.length) return 0;
        setCart([...saved.cart(), ...ok.map((ref) => ({ ref, qty }))]);
        setCartOpen(true);
        const n = ok.length * qty;
        announce(ok.length === 1 ? `${parseRef(ok[0])!.product.name} added to your cart` : `${n} pieces added to your cart`);
        return ok.length;
      },
      setQty(ref: string, qty: number) {
        setCart(saved.cart().map((l) => (l.ref === ref ? { ref, qty } : l)));
        const name = parseRef(ref)?.product.name;
        announce(qty > 0 ? `${name}, quantity ${qty}` : `${name} removed from your cart`);
      },
      setGift(next: Gift) {
        const gift = cleanGift(next);
        save(COOKIES.gift, encode(gift));
        setState((s) => ({ ...s, gift }));
      },
      addToStack(ref: string) {
        const cur = saved.stack();
        if (cur.length >= MAX_STACK) return false;
        setStack([...cur, ref]);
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
      placeDemoOrder(order: Order) {
        save(COOKIES.order, encodeOrder(order));
        setCart([]);
        save(COOKIES.gift, encode({ wrap: false, note: "" }));
        setState((s) => ({ ...s, gift: { wrap: false, note: "" } }));
      },
    };
  }, [announce]);

  const value = useMemo(() => ({ ...state, ...actions, cartOpen, setCartOpen, announce }), [state, actions, cartOpen, announce]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <p role="status" aria-live="polite" className="sr-only">{message}</p>
    </Ctx.Provider>
  );
}
