"use client";
import Link from "next/link";
import { completeSelection, formatPrice, productHref, wornWith, type Product } from "@/lib/catalog";
import { offerOf } from "@/lib/offer";
import { leadSrcSet } from "@/lib/renders";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

/** The end of a product page: the pieces made to match it, large, each one a link. */
export function WornWith({ product: p, finish }: { product: Product; finish?: string }) {
  const { wrist } = useShop(), pieces = wornWith(p).slice(0, 3);
  if (!pieces.length) return null;
  return (
    <section aria-labelledby="worn-with" className="mx-auto max-w-shop px-gutter pt-section">
      <h2 id="worn-with" className="text-section">Worn with {p.name}</h2>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-12 lg:gap-x-10 xl:gap-x-14">
        {pieces.map((q, i) => {
          const sel = completeSelection(q, { finish }), o = offerOf(q, sel, wrist);
          return (
            <Link
              key={q.slug} href={productHref(q, sel.finish ? { finish: sel.finish } : {})} data-testid="related-card"
              className={cn("group block", i === 0 ? cn("col-span-2 lg:col-span-7 lg:row-span-2", pieces.length === 3 && "lg:self-center") : pieces.length === 2 ? "col-span-2 lg:col-span-5 lg:self-end" : "lg:col-span-5")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={leadSrcSet(q, sel).split(" ")[0]} srcSet={leadSrcSet(q, sel)} sizes={i === 0 ? "(min-width: 1600px) 830px, (min-width: 1024px) 53vw, 62vw" : "(min-width: 1024px) 38vw, 46vw"} alt="" width={960} height={720} loading="lazy" decoding="async" className={cn("aspect-[4/3] w-full object-cover", o.soldOut && "opacity-60")} />
              <span className={cn("flex items-baseline justify-between gap-x-4", i > 0 && pieces.length === 3 && "max-lg:block")}>
                <span className={cn("font-serif underline decoration-transparent decoration-1 underline-offset-[0.16em] transition-colors duration-fast group-hover:decoration-ink", i === 0 ? "text-name-lg" : "text-name lg:text-name-lg")}>{q.name}</span>
                <span className="block shrink-0 text-soft">{o.soldOut ? "Sold out" : `${o.from ? "from " : ""}${formatPrice(o.price)}`}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
