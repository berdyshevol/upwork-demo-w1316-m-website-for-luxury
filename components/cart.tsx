"use client";
import Link from "next/link";
import { formatPrice, describeSelection, makeRef, parseRef, productHref } from "@/lib/catalog";
import { cartTotals, MAX_QTY, suggestionsFor, type CartItem } from "@/lib/shop-state";
import { POLICY } from "@/lib/site";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { buttonClass } from "@/components/ui/button";
import { fitFor, inSize } from "@/lib/wrist";
import { ProductPicture } from "./picture";
import { useShop } from "./shop-provider";

export function FreeShippingBar({ left }: { left: number }) {
  const done = POLICY.freeShippingFrom - left;
  return (
    <div>
      <p className="text-sm" data-testid="free-shipping">
        {left > 0 ? `${formatPrice(left)} away from free standard shipping` : "Standard shipping is free on this order"}
      </p>
      <div className="mt-2 h-0.5 overflow-hidden bg-line" aria-hidden><div className="h-full origin-left bg-lacquer transition-transform duration-200" style={{ transform: `scaleX(${done / POLICY.freeShippingFrom})` }} /></div>
    </div>
  );
}

function Line({ item, onNavigate }: { item: CartItem; onNavigate?: () => void }) {
  const { setQty } = useShop();
  const { product, sel, ref, qty, price } = item;
  const about = [product.name, describeSelection(product, sel)].filter(Boolean).join(", ");
  const step = "flex h-11 w-11 items-center justify-center text-lg disabled:text-line";
  return (
    <li data-testid="cart-line" className="flex gap-4 py-5">
      <Link href={productHref(product, sel)} onClick={onNavigate} className="w-24 shrink-0" aria-label={product.name}><ProductPicture product={product} sel={sel} decorative sizes="96px" /></Link>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-3">
          <Link href={productHref(product, sel)} onClick={onNavigate} className="font-serif text-name leading-tight hover:underline hover:underline-offset-4">{product.name}</Link>
          <span data-testid="line-total">{formatPrice(price * qty)}</span>
        </div>
        <p className="mt-1 text-sm text-soft">{describeSelection(product, sel)}</p>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center rounded border border-edge">
            <button className={step} aria-label={`One fewer ${about}`} disabled={qty <= 1} onClick={() => setQty(ref, qty - 1)}>−</button>
            <span data-testid="line-qty" className="w-7 text-center text-sm">{qty}</span>
            <button className={step} aria-label={`One more ${about}`} disabled={qty >= MAX_QTY} onClick={() => setQty(ref, qty + 1)}>+</button>
          </div>
          <button className="min-h-11 text-sm text-soft link hover:text-ink" aria-label={`Remove ${about}`} onClick={() => setQty(ref, 0)}>Remove</button>
        </div>
      </div>
    </li>
  );
}

export function CartLines({ onNavigate }: { onNavigate?: () => void }) {
  const { cart } = useShop();
  return <ul className="divide-y divide-line">{cartTotals(cart).items.map((i) => <Line key={i.ref} item={i} onNavigate={onNavigate} />)}</ul>;
}

export function GiftFields({ idPrefix }: { idPrefix: string }) {
  const { gift, setGift } = useShop();
  return (
    <div>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" checked={gift.wrap} onChange={(e) => setGift({ ...gift, wrap: e.target.checked })} className="h-5 w-5 accent-lacquer" />
        This is a gift: wrap it, leave prices off the slip
      </label>
      {gift.wrap && (
        <div className="mt-2">
          <label htmlFor={`${idPrefix}-note`} className="text-sm">Message on the card (optional)</label>
          <textarea id={`${idPrefix}-note`} rows={3} maxLength={POLICY.noteMax} value={gift.note} onChange={(e) => setGift({ ...gift, note: e.target.value })} className="mt-1 w-full rounded border border-edge bg-raised p-3" />
          <p className="text-right text-sm text-soft">{POLICY.noteMax - gift.note.length} characters left</p>
        </div>
      )}
    </div>
  );
}

function Suggestions() {
  const { cart, addToCart, wrist } = useShop();
  const slugs = suggestionsFor(cart);
  if (!slugs.length) return null;
  return (
    <section className="border-t border-line py-5" aria-label="Goes with your bag">
      <h3>Goes with these</h3>
      <ul className="mt-2">
        {slugs.map((slug) => {
          // Offer it in the metal and size already in the bag, or in the visitor's own size.
          const p = parseRef(slug)!.product;
          const { items } = cartTotals(cart);
          const like = { finish: items.find((i) => i.sel.finish)?.sel.finish, size: items.find((i) => i.sel.size)?.sel.size };
          const item = parseRef(makeRef(p, inSize(p, like, wrist)))!;
          if (!item.available || (wrist !== null && p.options.size && fitFor(p, wrist).size === null)) return null;
          return (
            <li key={slug} className="flex items-center gap-3 py-2">
              <ProductPicture product={p} sel={item.sel} decorative sizes="64px" className="w-16 shrink-0" />
              <span className="min-w-0 flex-1 text-sm"><span className="block font-serif text-lg leading-tight">{p.name}</span><span className="text-soft">{describeSelection(p, item.sel)}</span></span>
              <button onClick={() => addToCart([item.ref])} aria-label={`Add ${p.name} to bag`} className="min-h-11 text-sm link">Add {formatPrice(item.price)}</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen } = useShop();
  const { count, subtotal, toFreeShipping } = cartTotals(cart);
  const close = () => setCartOpen(false);
  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent className="p-0 sm:p-0" data-testid="cart-drawer">
        <div className="px-6 pb-4 pt-6">
          <SheetTitle className="font-serif text-3xl">Your bag</SheetTitle>
          {count > 0 && <div className="mt-4"><FreeShippingBar left={toFreeShipping} /></div>}
        </div>
        {count > 0 ? (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-line px-6">
              <CartLines onNavigate={close} />
              <Suggestions />
            </div>
            <div className="border-t border-line px-6 pb-6 pt-4">
              <p className="flex justify-between"><span>Subtotal</span><span data-testid="cart-subtotal">{formatPrice(subtotal)}</span></p>
              <Link href="/checkout" onClick={close} className={buttonClass("primary", "lg", "mt-4 w-full")}>Continue to demo checkout</Link>
              <Link href="/cart" onClick={close} className="mt-1 flex min-h-11 items-center justify-center text-sm link">View bag and add a gift note</Link>
            </div>
          </>
        ) : (
          <div className="px-6">
            <p className="text-soft">Nothing here yet.</p>
            <Link href="/shop" onClick={close} className={buttonClass("outline", "lg", "mt-6 w-full")}>Shop all jewelry</Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function EmptyCart() {
  return (
    <div className="py-10">
      <p className="text-lg text-soft">Your bag is empty. A single gold strand is a good place to begin.</p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Link href="/shop" className={buttonClass()}>Shop all jewelry</Link>
        <Link href="/stack" className={buttonClass("outline")}>Build a stack</Link>
      </div>
    </div>
  );
}

export function CartPageView() {
  const { cart } = useShop();
  const { count, subtotal, delivery, total, toFreeShipping } = cartTotals(cart);
  if (!count) return <EmptyCart />;
  return (
    <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
      <CartLines />
      <aside className="h-fit space-y-6 bg-raised p-6 sm:p-8">
        <FreeShippingBar left={toFreeShipping} />
        <GiftFields idPrefix="cart" />
        <dl className="space-y-2 border-t border-line pt-4">
          <div className="flex justify-between"><dt>Subtotal</dt><dd data-testid="cart-subtotal">{formatPrice(subtotal)}</dd></div>
          <div className="flex justify-between text-soft"><dt>Standard shipping</dt><dd>{delivery ? formatPrice(delivery) : "Free"}</dd></div>
          <div className="flex justify-between text-read font-medium"><dt>Total</dt><dd data-testid="cart-total">{formatPrice(total)}</dd></div>
        </dl>
        <Link href="/checkout" className={buttonClass("primary", "lg", "w-full")}>Continue to demo checkout</Link>
        <p className="text-sm text-soft">Leaves the studio in {POLICY.dispatch}. Returns within {POLICY.returnDays} days.</p>
      </aside>
    </div>
  );
}
