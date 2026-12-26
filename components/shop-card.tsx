"use client";
import Link from "next/link";
import { useState } from "react";
import { descriptionOf, formatPrice, materialOf, productHref, type Product, type Selection } from "@/lib/catalog";
import { shownIn, type View } from "@/lib/filters";
import { offerOf } from "@/lib/offer";
import { cardSrcSet, leadSrcSet, pictureId } from "@/lib/renders";
import { buttonClass } from "@/components/ui/button";
import { MetalDots } from "./option-picker";
import { QuickAdd } from "./quick-add";
import { WishButton } from "./wish-button";
import { fetchAhead, TurnPicture, type Shown } from "./turn-picture";
import { cn } from "@/lib/utils";

/** How much of the row a card takes. Phones get a picture of about twice the drawn size; three times costs data and cannot be seen. */
export const SIZES = {
  third: "(min-width: 1600px) 460px, (min-width: 1024px) 29vw, (min-width: 640px) 45vw, 30vw",
  half: "(min-width: 1600px) 710px, (min-width: 1024px) 44vw, (min-width: 640px) 45vw, 30vw",
  wide: "(min-width: 1600px) 710px, (min-width: 1024px) 44vw, (min-width: 640px) 45vw, 62vw",
  solo: "(min-width: 1600px) 460px, (min-width: 1024px) 29vw, (min-width: 640px) 45vw, 62vw",
  lead: "(min-width: 1600px) 830px, (min-width: 1024px) 53vw, 62vw",
} as const;
export type CardSize = keyof typeof SIZES;
export const shotOf = (p: Product, sel: Selection, size: CardSize) => ({ id: pictureId(p, sel), srcSet: size === "third" || size === "solo" ? cardSrcSet(p, sel) : leadSrcSet(p, sel) });

/** A piece on a collection page. Nothing sits on the picture, and nothing the page has already said is
 *  repeated: only a size that is loose, sold out or not made gets a line. */
export function ShopCard({ p, view, asked, gift, size = "third", eager, first, shown, onAdded }: {
  p: Product; view: View; /** The size named in the address: links keep it. */ asked?: string; gift: boolean; size?: CardSize; eager?: boolean; first?: boolean; shown: Shown; onAdded: (ref: string) => void;
}) {
  const metal = shownIn(p, view.metals).finish;
  // A dot changes this card only, until the next choice for the whole page.
  const [own, setOwn] = useState<{ under?: string; finish?: string }>({ under: metal });
  if (own.under !== metal) setOwn({ under: metal });
  const mine = own.under === metal ? own.finish : undefined, finish = mine ?? metal, sel: Selection = finish ? { finish } : {};
  const o = offerOf(p, sel, view.wrist), lead = size === "lead";
  let href = productHref(p, { ...sel, ...(asked && p.options.size?.includes(asked) ? { size: asked } : {}) });
  if (asked && p.options.size && !href.includes("size=")) href += `${href.includes("?") ? "&" : "?"}size=${asked}`; // also the usual size: the wrist kept in the cookie may be another

  return (
    <article data-testid="product-card" className={cn("flex h-full flex-col", lead && "lg:grid lg:grid-cols-12 lg:items-center lg:gap-x-12")}>
      {/* Side by side the words are a link of their own, so the picture is only a larger target for the pointer. */}
      <Link href={href} className={cn("group block", lead && "lg:col-span-7")} {...(lead && { "aria-hidden": true, tabIndex: -1 })}>
        <div data-testid="product-image" className={cn(o.soldOut && "opacity-60")}>
          <TurnPicture slug={p.slug} shot={shotOf(p, sel, size)} sizes={SIZES[size]} shown={shown} together={!mine} eager={eager} first={first} />
        </div>
        {!lead && <Words p={p} sel={sel} o={o} />}
      </Link>
      <div className={cn(lead ? "lg:col-span-5" : "mt-auto")}>
        {lead && <Link href={href} className="group block"><Words p={p} sel={sel} o={o} lead /></Link>}
        {lead && <p className="mt-4 max-w-prose text-soft">{descriptionOf(p, sel)}</p>}
        {(!lead || p.options.finish) && (
          <div className={cn("flex h-11 items-center", lead && "mt-4")}>
            <MetalDots
              product={p} value={finish} small
              onChange={(f) => setOwn({ under: metal, finish: f })}
              onNear={(f) => fetchAhead([shotOf(p, { finish: f }, size)], SIZES[size])}
            />
            {!lead && <WishButton slug={p.slug} name={p.name} className={cn("needs-js ml-auto w-8 sm:w-11", o.odd && !o.canAdd && "max-sm:hidden")} />}
            {!lead && <Buy {...{ p, sel, view, gift, onAdded, o, href }} className="-mr-1 flex h-11 items-center px-1 underline decoration-1 underline-offset-[5px] hover:decoration-2 sm:ml-2" />}
          </div>
        )}
        {lead && (
          <div className="mt-5 flex items-center gap-2">
            <Buy {...{ p, sel, view, gift, onAdded, o, href }} label="Add to bag" className={buttonClass("primary", "lg", "max-sm:flex-1 sm:min-w-60")} />
            <WishButton slug={p.slug} name={p.name} className="needs-js w-14" />
          </div>
        )}
      </div>
    </article>
  );
}

type Offer = ReturnType<typeof offerOf>;
function Words({ p, sel, o, lead }: { p: Product; sel: Selection; o: Offer; lead?: boolean }) {
  return (
    <>
      <div className={cn("mt-2 lg:mt-1", !lead && "lg:flex lg:items-baseline lg:justify-between lg:gap-x-4")}>
        <h3 data-testid="product-name" className={cn("font-serif font-normal decoration-1 underline-offset-[5px] group-hover:underline", lead ? "text-name-lg" : "text-[1.25rem] leading-tight sm:text-[1.625rem]")}>{p.name}</h3>
        <p className={cn("shrink-0", lead && "mt-2 text-read")}>{o.soldOut ? <span className="text-soft">Sold out</span> : <>{o.from && <span className="text-soft">from </span>}<span data-testid="product-price">{formatPrice(o.price)}</span></>}</p>
      </div>
      <p data-testid="product-material" className={cn("mt-0.5 text-sm text-soft", !lead && "max-sm:min-h-[2.625rem]")}>{materialOf(p, sel)}</p>
      {o.odd && <p data-testid="card-size" className="mt-0.5 text-sm">{o.size}</p>}
    </>
  );
}

function Buy({ p, sel, view, gift, onAdded, o, href, className, label }: { p: Product; sel: Selection; view: View; gift: boolean; onAdded: (ref: string) => void; o: Offer; href: string; className: string; label?: string }) {
  if (o.soldOut) return null;
  if (!o.canAdd) return <Link href={href} aria-label={`See sizes of ${p.name}`} className={className}>See sizes</Link>;
  return <QuickAdd p={p} sel={sel} wrist={view.wrist} gift={gift} onAdded={onAdded} className={className}>{label}</QuickAdd>;
}
