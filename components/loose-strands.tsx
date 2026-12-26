"use client";
import Link from "next/link";
import { completeSelection, formatPrice, getProduct, materialOf, productHref, PRODUCTS, type Product } from "@/lib/catalog";
import { offerOf } from "@/lib/offer";
import { LOOSE_STRANDS } from "@/lib/renders";
import { StrandPicture } from "./picture";
import { useShop } from "./shop-provider";
import { WhenNear } from "./when-near";

const ROWS = LOOSE_STRANDS.map((slug) => getProduct(slug)!);

/** Five strands laid out along the bench at one scale, from 3 mm beads to 6 mm. Each row is one link. */
export function LooseStrands() {
  const all = <Link href="/shop" className="link inline-flex min-h-11 items-center">All {PRODUCTS.length} pieces</Link>;
  return (
    <section className="pt-section" aria-labelledby="loose">
      <div className="mx-auto flex max-w-shop items-baseline justify-between gap-6 px-gutter">
        <h2 id="loose" className="text-section">Loose strands, side by side at one scale</h2>
        <span className="hidden shrink-0 lg:block">{all}</span>
      </div>
      <div className="mt-2 lg:mt-5">{ROWS.map((p) => <Row key={p.slug} p={p} />)}</div>
      <div className="px-gutter pt-3 lg:hidden">{all}</div>
    </section>
  );
}

function Row({ p }: { p: Product }) {
  const { wrist } = useShop();
  const sel = completeSelection(p), o = offerOf(p, sel, wrist);
  return (
    <Link href={productHref(p)} data-testid="product-card" className="group block pt-6 focus-visible:-outline-offset-2 lg:pt-3">
      <div className="mx-auto max-w-shop px-gutter lg:grid lg:grid-cols-[5fr_4fr_10rem_5rem] lg:items-baseline lg:gap-x-6">
        <div className="flex items-baseline justify-between gap-4 lg:contents">
          <h3 data-testid="product-name" className="font-serif text-name-lg font-normal underline decoration-transparent decoration-1 underline-offset-[0.16em] transition-colors duration-fast group-hover:decoration-ink group-focus-visible:decoration-ink">{p.name}</h3>
          <p className="whitespace-nowrap lg:order-3 lg:text-right">{o.from && <span className="text-soft">from </span>}<span data-testid="product-price">{formatPrice(o.price)}</span></p>
        </div>
        <div className="flex items-baseline justify-between gap-4 text-sm lg:contents lg:text-base">
          <p data-testid="product-material" className="text-soft">{materialOf(p, sel)}</p>
          <p className="shrink-0 text-right lg:order-2">{o.size && <span data-testid="card-size">{o.size}</span>}</p>
        </div>
      </div>
      <WhenNear margin="250px" className="-mb-2 -mt-1.5 aspect-[1170/240] w-full lg:-mb-[0.8vw] lg:-mt-[1vw] lg:aspect-[9/1]"><StrandPicture product={p} sel={sel} /></WhenNear>
    </Link>
  );
}
