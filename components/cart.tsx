"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { describeSelection, formatPrice, getProduct, materialOf, optionsOf, productHref } from "@/lib/catalog";
import { cartTotals, MAX_QTY, sizeNoteFor, suggestionFor, type CartItem, type CartLine } from "@/lib/shop-state";
import { POLICY } from "@/lib/site";
import { beadSrc } from "@/lib/renders";
import { patternOf } from "@/lib/strand";
import { wristText } from "@/lib/wrist";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { buttonClass } from "@/components/ui/button";
import { useBuyBar } from "./buying-row";
import { ChangePiece } from "./change-piece";
import { GiftCard } from "./gift-card";
import { LaidPiece } from "./laid-piece";
import { Page } from "./page";
import { StrandPicture } from "./picture";
import { QuickAdd } from "./quick-add";
import { Sum } from "./sum";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

const aboutOf = ({ product, sel }: CartItem) => [product.name, describeSelection(product, sel)].filter(Boolean).join(", ");

// --- One piece in the bag --------------------------------------------------------

function Steps({ item }: { item: CartItem }) {
  const { setQty } = useShop();
  const { ref, qty } = item, about = aboutOf(item);
  const step = "flex h-11 w-11 items-center justify-center disabled:cursor-not-allowed disabled:text-edge";
  const sign = (d: string) => <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.25"><path d={d} /></svg>;
  return (
    <div className="-ml-[15px] flex items-center">
      <button type="button" className={step} aria-label={`One fewer ${about}`} disabled={qty <= 1} onClick={() => setQty(ref, qty - 1)}>{sign("M1 7h12")}</button>
      <span data-testid="line-qty" className="w-7 text-center">{qty}</span>
      <button type="button" className={step} aria-label={`One more ${about}`} disabled={qty >= MAX_QTY} onClick={() => setQty(ref, qty + 1)}>{sign("M1 7h12M7 1v12")}</button>
    </div>
  );
}

interface LineActions { onRemove: () => void; onChange: () => void; onSwitch: (nextRef: string) => void; onNavigate?: () => void }

/** The words and the quantity come before the strands on a phone, so a second strand never moves the
 *  button under the finger. A wide page has the strands on the left. */
function Line({ item, page, eager, onRemove, onChange, onSwitch, onNavigate }: { item: CartItem; page: boolean; eager: boolean } & LineActions) {
  const { cart, wrist, gift } = useShop();
  const { product: p, sel, ref, qty, price } = item, about = aboutOf(item);
  const note = sizeNoteFor(item, cart, wrist, gift.wrap);
  return (
    <li data-testid="cart-line" data-line={ref} className={cn("grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-t border-line", page ? "pb-4 pt-5 lg:grid-cols-[12rem_minmax(0,1fr)_auto] lg:grid-rows-[auto_1fr] lg:gap-x-6 lg:py-5 xl:gap-x-10 xl:grid-cols-[19rem_minmax(0,1fr)_auto]" : "pb-2 pt-3")}>
      <div className={cn(page && "lg:col-start-2")}>
        <Link data-name href={productHref(p, sel)} onClick={onNavigate} className={cn("font-serif hover:underline hover:decoration-1 hover:underline-offset-4", page ? "py-1.5 text-name-lg lg:text-[2.25rem]" : "py-2 text-2xl leading-tight")}>{p.name}</Link>
        <p className={cn("text-soft", page ? "mt-1" : "text-sm")}>
          <span className="mr-3">{describeSelection(p, sel)}</span>{" "}
          <button type="button" data-change aria-haspopup="dialog" aria-label={`Change ${about}`} onClick={onChange} className="link inline py-3 text-ink">Change</button>
        </p>
      </div>
      <div className={cn("text-right", page ? "pt-2 lg:col-start-3 lg:pt-1.5" : "pt-0.5")}>
        <p data-testid="line-total" className="text-read">{formatPrice(price * qty)}</p>
        {qty > 1 && <p className="text-sm text-soft">{formatPrice(price)} each</p>}
      </div>
      <div className={cn("col-span-2", page && "lg:col-start-2")}>
        <div className={cn("flex items-center justify-between", page && "mt-1 lg:justify-start lg:gap-6")}>
          <Steps item={item} />
          <button type="button" aria-label={`Remove ${about}`} onClick={onRemove} className={cn("link min-h-11 text-soft hover:text-ink", !page && "text-sm")}>Remove</button>
        </div>
        {qty >= MAX_QTY && <p className="pb-1 text-sm text-soft">{MAX_QTY} is the most per piece</p>}
        {note && (
          <p data-testid="size-note" className="pb-1 text-sm text-soft">
            Your {wristText(wrist!)} in wrist takes {note.label}.{" "}
            <button type="button" onClick={() => onSwitch(note.ref)} className="link inline py-[13px] text-ink">
              Switch to {note.label}, {note.more ? `${formatPrice(Math.abs(note.more))} ${note.more < 0 ? "less" : "more"}` : "same price"}
            </button>
          </p>
        )}
      </div>
      <div className={cn("col-span-2", page ? "mt-1 lg:col-span-1 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-0" : "mt-0.5")}>
        <LaidPiece product={p} sel={sel} qty={qty} most={page ? 3 : 2} place={page ? "page" : "drawer"} eager={eager} />
      </div>
    </li>
  );
}

// --- All of them -----------------------------------------------------------------

/** The pieces in the bag, with everything that can be done to one of them, and what is said when there are none. */
function Pieces({ page, onNavigate }: { page: boolean; onNavigate?: () => void }) {
  const { cart, added, wrist, gift, setQty, replaceLine, restoreLine } = useShop();
  const root = useRef<HTMLDivElement>(null);
  const [removed, setRemoved] = useState<{ line: CartLine; name: string; /** Its place in the bag, and in this list. */ index: number; at: number } | null>(null);
  const [changing, setChanging] = useState<CartItem | null>(null), changed = useRef("");
  // Strands that appear from now on slide in; what the page opened with lies still.
  const [live, setLive] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLive(true), 60); return () => clearTimeout(t); }, []);

  const { items } = cartTotals(cart);
  // Straight after an add the new pieces lead, newest first. The bag itself keeps its order.
  const fresh = page ? [] : [...new Set(added)].flatMap((ref) => items.find((i) => i.ref === ref) ?? []);
  const shown = [...fresh, ...items.filter((i) => !fresh.includes(i))];
  const news = fresh.length ? added.filter((ref) => fresh.some((i) => i.ref === ref)).length : 0;
  const idea = items.length === 1 || items.length === 2 ? suggestionFor(cart, gift.wrap ? null : wrist) : null;

  const focusOn = (ref: string, what: "name" | "change") => setTimeout(() => root.current?.querySelector<HTMLElement>(`[data-line="${CSS.escape(ref)}"] [data-${what}]`)?.focus(), 0);
  const remove = (item: CartItem, at: number) => {
    setRemoved({ line: { ref: item.ref, qty: item.qty }, name: item.product.name, index: cart.findIndex((l) => l.ref === item.ref), at });
    setQty(item.ref, 0);
  };
  const undo = removed && !items.some((i) => i.ref === removed.line.ref) && (
    <li key="removed" data-testid="taken-out" className="flex min-h-[4.25rem] items-center justify-between gap-4 border-t border-line">
      <span><span className={cn("font-serif", page ? "text-[1.75rem] leading-tight" : "text-2xl leading-tight")}>{removed.name}</span> taken out.</span>
      <button key={removed.line.ref} type="button" autoFocus aria-label={`Undo, put ${removed.name} back`} className="link min-h-11 min-w-11" onClick={() => { restoreLine(removed.line, removed.index); setRemoved(null); focusOn(removed.line.ref, "name"); }}>Undo</button>
    </li>
  );
  const rows = shown.map((item, n) => (
    <Line
      key={item.ref} item={item} page={page} eager={n < 4} onNavigate={onNavigate} onRemove={() => remove(item, n)}
      onChange={() => { changed.current = item.ref; setChanging(item); }}
      onSwitch={(next) => { replaceLine(item.ref, next); focusOn(next, "change"); }}
    />
  ));
  if (undo) rows.splice(Math.min(removed.at, rows.length), 0, undo);
  return (
    <div ref={root} data-live={live || undefined}>
      {news > 0 && <p data-testid="just-added" className="pb-3">Just added{news > 1 && `, ${news} pieces`}</p>}
      {rows.length > 0 && <ul className={cn("border-line", page ? "lg:border-b" : "border-b")}>{rows}</ul>}
      {!items.length && <Empty page={page} onNavigate={onNavigate} />}
      {idea && <Suggestion key={idea.product.slug} idea={idea} wrist={gift.wrap ? null : wrist} gift={gift.wrap} page={page} onAdded={(ref) => focusOn(ref, "name")} onNavigate={onNavigate} />}
      <ChangePiece
        item={changing} onClose={() => setChanging(null)} onClosed={() => focusOn(changed.current, "change")}
        onUpdate={(next) => { replaceLine(changed.current, next); changed.current = next; setChanging(null); }}
      />
    </div>
  );
}

function Suggestion({ idea: { product: p, sel, offer, freesShipping }, wrist, gift, page, onAdded, onNavigate }: {
  idea: NonNullable<ReturnType<typeof suggestionFor>>; wrist: number | null; gift: boolean; page: boolean; onAdded: (ref: string) => void; onNavigate?: () => void;
}) {
  const metal = optionsOf(p).find((o) => o.id === "finish")?.values.find((v) => v.id === sel.finish)?.label;
  return (
    <section data-testid="suggestion" aria-label="Goes with these" className={cn(page ? "border-line pt-6 max-lg:border-t lg:pt-8" : "pb-3 pt-4 [@media(max-height:699px)]:hidden")}>
      <h2 className="text-base">Goes with these</h2>
      <div className="mt-1 flex items-center gap-3 sm:gap-4">
        <div className="-mr-6 shrink-0 sm:-mr-2"><LaidPiece product={p} sel={sel} place="list" /></div>
        <div className="min-w-0 flex-1">
          <Link href={productHref(p, offer.sel)} onClick={onNavigate} className="py-2.5 font-serif text-name hover:underline hover:decoration-1 hover:underline-offset-4">{p.name}</Link>
          <p className="text-sm text-soft">{offer.sized ? describeSelection(p, offer.sel) : metal ?? materialOf(p, sel)}</p>
          <p className="text-sm">{offer.from && "from "}{formatPrice(offer.price)}{freesShipping && ", makes shipping free"}</p>
        </div>
        <QuickAdd p={p} sel={sel} wrist={wrist} gift={gift} onAdded={onAdded} className="link min-h-11 min-w-11 shrink-0 text-right" />
      </div>
    </section>
  );
}

export function Empty({ page, onNavigate }: { page: boolean; onNavigate?: () => void }) {
  return (
    <div className={cn(page ? "pt-2" : "pt-1")}>
      <p className={cn("text-soft", page && "text-lg")}>Your bag is empty.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/shop" onClick={onNavigate} className={buttonClass()}>Shop all jewelry</Link>
        <Link href="/stack" onClick={onNavigate} className={buttonClass("outline")}>Build a stack</Link>
      </div>
    </div>
  );
}

/** One loose strand across the whole screen, under an empty bag. It stands outside the page column. */
export const LooseEnd = () => <div data-testid="loose-end" className="mt-6 overflow-hidden lg:mt-10"><StrandPicture product={getProduct("aurelia")!} /></div>;

// --- Shipping --------------------------------------------------------------------

/** How far the order is from free shipping: one bead on its way along a cord. At the end the cord is gone. */
function ShippingCord() {
  const { cart, added } = useShop();
  const { items, toFreeShipping: left, subtotal } = cartTotals(cart);
  const last = items.find((i) => i.ref === added[0]) ?? items.at(-1)!, bead = patternOf(last.product, last.sel)[0];
  if (!left) return <p data-testid="free-shipping">Standard shipping is free on this order.</p>;
  return (
    <div data-testid="free-shipping">
      <p>Shipping is {formatPrice(POLICY.shipping[0].price)}. Add {formatPrice(left)} more and it is free.</p>
      <div data-testid="cord" aria-hidden className="relative mt-3 h-[18px]">
        <div className="absolute inset-x-0 top-[9px] h-px bg-edge" />
        <div className="absolute right-0 top-px h-4 w-px bg-edge" />
        <div className="absolute right-full top-0 flex w-full justify-end transition-transform duration-state" style={{ transform: `translateX(${(subtotal / POLICY.freeShippingFrom) * 100}%)` }}>
          <span className="bead -mr-[9px]" style={{ "--b": "18px" } as CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={beadSrc(bead)} alt="" />
          </span>
        </div>
      </div>
    </div>
  );
}

// --- The drawer --------------------------------------------------------------------

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen } = useShop();
  const { count, subtotal } = cartTotals(cart);
  const close = () => setCartOpen(false);
  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent className="max-w-[30rem] bg-page p-0 sm:p-0" data-testid="cart-drawer">
        <div className="px-6 pb-4 pt-5 sm:px-8 sm:pt-6"><SheetTitle className="font-serif text-4xl leading-none">Your bag</SheetTitle></div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-2 sm:px-8"><Pieces page={false} onNavigate={close} /></div>
        {count > 0 && (
          <div className="border-t border-line px-6 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-8">
            <ShippingCord />
            <Link href="/checkout" onClick={close} aria-label={`Demo checkout, subtotal ${formatPrice(subtotal)}`} className={buttonClass("primary", "lg", "mt-4 w-full justify-between px-6")}>
              <span>Demo checkout</span><span data-testid="cart-subtotal">{formatPrice(subtotal)}</span>
            </Link>
            <Link href="/cart" onClick={close} className="link mt-1 flex min-h-11 items-center text-sm">View bag or write a gift card</Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

// --- The page ----------------------------------------------------------------------

export function CartPageView() {
  const { count } = cartTotals(useShop().cart);
  return (
    <>
      <Page title="Your bag">
        <div className="mt-6 grid grid-cols-1 gap-x-16 gap-y-12 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:gap-x-28">
          <Pieces page />
          {count > 0 && <Summary />}
        </div>
      </Page>
      {!count && <LooseEnd />}
    </>
  );
}

function Summary() {
  const { subtotal, delivery, total } = cartTotals(useShop().cart);
  const button = useRef<HTMLDivElement>(null), { hidden } = useBuyBar(button);
  return (
    <aside aria-label="Summary" className="space-y-7 border-t border-ink pt-5 lg:sticky lg:top-24">
      <ShippingCord />
      <GiftCard />
      <dl className="space-y-1.5">
        <Sum label="Subtotal" testId="cart-subtotal">{formatPrice(subtotal)}</Sum>
        <Sum label="Standard shipping">{delivery ? formatPrice(delivery) : "Free"}</Sum>
        <Sum label="Total" testId="cart-total" last>{formatPrice(total)}</Sum>
      </dl>
      <div>
        <div ref={button}><Link href="/checkout" className={buttonClass("primary", "lg", "w-full")}>Continue to demo checkout</Link></div>
        <p className="mt-3 text-sm text-soft">Leaves the studio in {POLICY.dispatch}. Returns within {POLICY.returnDays} days.</p>
      </div>
      <div data-buy-bar data-checkout-bar data-testid="checkout-bar" className={cn("fixed inset-x-0 bottom-0 z-30 !mt-0 border-t border-line bg-raised pb-[env(safe-area-inset-bottom)] lg:hidden", !hidden && "invisible")}>
        <div className="flex h-16 items-center justify-between gap-4 px-gutter">
          <p><span className="text-soft">Total </span><span className="font-medium">{formatPrice(total)}</span></p>
          <Link href="/checkout" className={buttonClass("primary", "md")}>Demo checkout</Link>
        </div>
      </div>
    </aside>
  );
}
