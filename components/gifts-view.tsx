"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GIFT_SETS, itemsOf, type Bundle } from "@/lib/bundles";
import { completeSelection, formatPrice, getProduct, parseRef, productHref } from "@/lib/catalog";
import { BUDGETS, cleanSize, cleanWho, giftHref, parseGiftView, RECIPIENTS, setHref, setPrice, type GiftView } from "@/lib/gifts";
import { offerOf } from "@/lib/offer";
import { SIZE_CHART } from "@/lib/options";
import { leadSrcSet, pictureId } from "@/lib/renders";
import { wristOfSize, type SizeId } from "@/lib/wrist";
import { BagBar } from "./bag-bar";
import { NoteField, NoteLeft } from "./gift-card";
import { MeasureBracelet } from "./measure-sheet";
import { choiceClass } from "./option-picker";
import { SetPicture } from "./picture";
import { ProductCard } from "./product-card";
import { useShop } from "./shop-provider";
import { fetchAhead, TurnPicture } from "./turn-picture";
import { cn } from "@/lib/utils";

const ON_CARD = "(min-width: 1600px) 510px, (min-width: 1024px) 31vw, (min-width: 640px) 52vw, 68vw";
const leadShot = (who: GiftView["who"]) => { const p = getProduct(RECIPIENTS.find((r) => r.id === who)!.lead)!; return { id: pictureId(p), srcSet: leadSrcSet(p, {}) }; };

/** The gift page: the card first, then who it is for, her size once, and four pieces. The person and the size
 *  are in the address; the words are the bag's own gift note. The buyer's wrist is neither read nor changed. */
export function GiftsView() {
  const { gift, setGift, cart, setQty, announce } = useShop();
  const search = useSearchParams().toString();
  const [view, setView] = useState(() => parseGiftView(new URLSearchParams(search)));
  // Links and the back button change the address from outside. Old links name the person after a #.
  useEffect(() => {
    const read = () => {
      const old = cleanWho(location.hash.slice(1)), next = parseGiftView(new URLSearchParams(location.search));
      if (!old) return setView(next);
      setView({ ...next, who: old });
      window.history.replaceState(null, "", giftHref({ ...next, who: old }));
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, [search]);

  const { who, size } = view, r = RECIPIENTS.find((x) => x.id === who)!, wrist = size ? wristOfSize(size) : null, lead = getProduct(r.lead)!;
  const go = (next: GiftView) => { setView(next); window.history.replaceState(null, "", giftHref(next)); };
  /** A real link that changes the page on the spot; a new tab still works. */
  const pick = (next: GiftView) => ({
    href: giftHref(next), scroll: false, prefetch: false,
    onClick: (e: React.MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); go(next); },
  });
  const sizes = useRef<HTMLDivElement>(null), chart = SIZE_CHART.find((s) => s.id === size);

  // --- The card, and the wrapping that follows from it -----------------------------
  const opened = useRef(gift.wrap), here = useRef(0); // wrapped before this page; pieces added from it
  const write = (note: string) => setGift({ note, wrap: note.trim() ? true : opened.current || here.current > 0 });
  const [last, setLast] = useState<{ ref: string; undone: boolean; wrapped: boolean } | null>(null);
  const onAdded = (ref: string) => {
    const { product, sel } = parseRef(ref)!;
    here.current++;
    setGift({ ...gift, wrap: true });
    setLast({ ref, undone: false, wrapped: !gift.wrap });
    announce(`${product.name} added to your bag. This order will be gift wrapped`);
    if (!size && product.options.size) go({ who, size: cleanSize(sel.size) }); // asked once
  };
  const undo = () => {
    const held = last && cart.find((l) => l.ref === last.ref);
    if (!held) return;
    here.current--;
    setQty(held.ref, held.qty - 1);
    if (last.wrapped && !gift.note.trim()) setGift({ ...gift, wrap: false });
    setLast({ ...last, undone: true });
    document.querySelector<HTMLElement>(`[data-add="${held.ref.split("~")[0]}"]`)?.focus({ preventScroll: true });
  };
  const has = !!gift.note.trim(), price = offerOf(lead, { finish: completeSelection(lead).finish }, wrist, false);

  return (
    <>
      <noscript><style>{".needs-js { display: none !important }"}</style></noscript>
      <section aria-labelledby="gift-title" className="mx-auto max-w-shop px-gutter pt-6 [overflow-x:clip] lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:pt-14">
        <div className="lg:col-span-5">
          <h1 id="gift-title">Write the card first</h1>
          <p className="mt-3 max-w-[36ch] text-pretty text-lg text-soft lg:mt-5">Your words stay with the order. Or choose the gift and write it later.</p>
        </div>

        <div className="mt-9 sm:mt-16 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:mt-14">
          <div className="relative">
            <label htmlFor="card-note" className="sr-only">Message on the card</label>
            <NoteField id="card" large note={gift.note} onNote={write} placeholder="Write a few words" className="gift-paper" pad="gift-words" />
            {/* It lies across the corner of the card and never takes a tap. */}
            <div data-testid="card-bracelet" className="gift-bracelet pointer-events-none absolute">
              <TurnPicture slug="gift-card" shot={leadShot(who)} sizes={ON_CARD} shape="aspect-square object-contain" alt={lead.name} eager first />
            </div>
          </div>
          <div className="flex min-h-11 items-center justify-between gap-4">
            <Link data-testid="lead-link" href={productHref(lead)} className="link inline-flex min-h-11 items-center">{lead.name}, {price.from && "from "}{formatPrice(price.price)}</Link>
            <p data-testid="card-kept" className="text-right text-sm text-soft">{has ? "Kept for your bag" : "No prices on the slip"}</p>
          </div>
          <NoteLeft id="card" note={gift.note} />
          <noscript><p className="text-sm text-soft">Writing on the card needs JavaScript. The pieces below do not.</p></noscript>
        </div>

        <nav aria-label="Who is it for" className="mt-1 grid grid-cols-2 gap-x-4 lg:col-span-5 lg:mt-9 lg:block">
          {RECIPIENTS.map((x) => (
            <div key={x.id}>
              <Link
                {...pick({ who: x.id, size })} aria-current={x.id === who || undefined}
                onPointerEnter={() => fetchAhead([leadShot(x.id)], ON_CARD)} onFocus={() => fetchAhead([leadShot(x.id)], ON_CARD)}
                className="group inline-flex min-h-12 items-center font-serif text-[1.375rem] leading-tight max-[359px]:text-lg lg:min-h-14 lg:text-[2rem]"
              >
                <span className={choiceClass(x.id === who)}>{x.title}</span>
              </Link>
            </div>
          ))}
        </nav>
      </section>

      <section aria-labelledby="gift-pieces" className="mx-auto max-w-shop px-gutter pt-4 lg:pt-24">
        <div className="lg:flex lg:flex-wrap lg:items-center lg:gap-x-10">
          <p id="gift-size">Bracelet size, if you know it</p>
          <div ref={sizes} role="group" aria-labelledby="gift-size" className="flex justify-between sm:justify-start sm:gap-x-8">
            {SIZE_CHART.map((s) => (
              <Link key={s.id} {...pick({ who, size: s.id })} aria-current={s.id === size || undefined} className="group inline-flex min-h-11 min-w-11 items-center max-[359px]:text-sm">
                <span className={choiceClass(s.id === size)}>{s.label}</span>
              </Link>
            ))}
          </div>
          <div className="flex min-h-11 items-center gap-x-5">
            {chart && <p data-testid="gift-wrist" className="text-soft">For a wrist of {chart.wristFrom} to {chart.wristTo} in</p>}
            {chart && <Link {...pick({ who, size: null })} onClick={(e) => { pick({ who, size: null }).onClick(e); sizes.current?.querySelector("a")?.focus({ preventScroll: true }); }} className="link inline-flex min-h-11 items-center">Clear</Link>}
            <MeasureBracelet hidden={!!size} onUse={(id: SizeId) => go({ who, size: id })} focusAfter="[aria-labelledby=gift-size] [aria-current]" />
          </div>
        </div>
        <h2 id="gift-pieces" className="mt-3 text-section lg:mt-10">{r.title}. <span className="font-normal text-soft">{r.line}</span></h2>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-9 lg:mt-5 lg:grid-cols-4 lg:gap-x-10">
          {r.picks.map((slug) => <ProductCard key={slug} p={getProduct(slug)!} giftWrist={wrist} onAdded={onAdded} />)}
        </div>
        <div className="mt-10 sm:flex sm:flex-wrap sm:items-center sm:gap-x-8">
          <p className="text-soft">Or start from a price</p>
          <ul className="flex flex-wrap gap-x-6 sm:gap-x-8">{BUDGETS.map((b) => <li key={b.href}><Link href={b.href} className="link inline-flex min-h-11 items-center">{b.label}</Link></li>)}</ul>
        </div>
      </section>

      <section aria-labelledby="gift-sets" className="mx-auto max-w-shop px-gutter pt-section">
        <h2 id="gift-sets" className="text-section">Two pieces that belong together</h2>
        <div className="mt-4 grid gap-y-4 sm:grid-cols-3 sm:gap-x-6 lg:mt-6 lg:gap-x-10">{GIFT_SETS.map((b) => <GiftSetCard key={b.slug} b={b} size={size} />)}</div>
      </section>
      {last && <BagBar last={last} onUndo={undo} gift />}
    </>
  );
}

function GiftSetCard({ b, size }: { b: Bundle; size: SizeId | null }) {
  const { price, from } = setPrice(b, size), names = [...new Set(itemsOf(b.pieces).map((i) => i.product.name))];
  return (
    <Link href={setHref(b, size)} data-testid="bundle-card" className="group flex items-center gap-4 sm:block">
      <div className="w-[44%] shrink-0 sm:w-auto"><SetPicture bundle={b} decorative sizes="(min-width: 1600px) 460px, (min-width: 640px) 30vw, 40vw" /></div>
      <div className="min-w-0 sm:mt-2">
        <h3 className="font-serif text-name font-normal leading-tight decoration-1 underline-offset-[5px] group-hover:underline lg:text-[1.625rem]">{b.name}</h3>
        <p className="mt-0.5 text-sm text-soft">{names.length > 1 ? names.join(" and ") : `${names[0]}, in two sizes`}</p>
        <p className="mt-0.5">{from && <span className="text-soft">from </span>}{formatPrice(price)}</p>
      </div>
    </Link>
  );
}
