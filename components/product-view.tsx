"use client";
import { useEffect, useRef, useState } from "react";
import { describeSelection, formatPrice, isAvailable, makeRef, materialOf, priceOf, productHref, type Product, type Selection } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { OptionPicker } from "./option-picker";
import { ProductPicture } from "./picture";
import { ProductWords } from "./product-shared";
import { WishButton } from "./wish-button";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

/** Necklaces, earrings and rings: still pictures from the same renderer. */
export function ProductView({ product: p, initial }: { product: Product; initial: Selection }) {
  const { addToCart } = useShop();
  const [sel, setSel] = useState(initial);
  const [close, setClose] = useState(false);
  const ok = isAvailable(p, sel), price = priceOf(p, sel);
  const choose = (next: Selection) => {
    setSel(next);
    window.history.replaceState(null, "", productHref(p, next)); // the variant can be shared and survives a reload
  };
  const add = () => addToCart([makeRef(p, sel)]);

  const buy = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((seen) => { const e = seen.at(-1)!; setBar(!e.isIntersecting && e.boundingClientRect.top < 0); });
    io.observe(buy.current!);
    return () => io.disconnect();
  }, []);

  return (
    <section className="mx-auto grid max-w-shop gap-x-12 px-gutter py-6 lg:grid-cols-12 lg:py-10">
      <div className="lg:col-span-7 lg:row-span-2">
        <div data-testid="product-hero-image"><ProductPicture product={p} sel={sel} detail={close} eager sizes="(min-width: 1024px) 55vw, 90vw" className="mx-auto lg:max-h-[72vh]" /></div>
        <div className="mt-2 flex gap-2">
          {[false, true].map((d) => (
            <button key={String(d)} onClick={() => setClose(d)} aria-pressed={close === d} aria-label={d ? "Show it close up" : "Show the whole piece"} className={cn("w-20 border-b-2 pb-1 lg:w-24", close === d ? "border-ink" : "border-transparent")}>
              <ProductPicture product={p} sel={sel} detail={d} decorative sizes="96px" />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-6 lg:col-span-5 lg:mt-0">
        <div className="flex items-start justify-between gap-4">
          <h1 className="lg:text-[4rem]">{p.name}</h1>
          <WishButton slug={p.slug} name={p.name} className="-mr-3 shrink-0" />
        </div>
        <p data-testid="product-material" className="mt-2 text-soft">{materialOf(p, sel)}</p>
        <p data-testid="product-price" className="mt-4 text-read font-medium">{formatPrice(price)}</p>
        <div className="mt-6"><OptionPicker product={p} sel={sel} onChange={choose} idPrefix="pdp" /></div>
        <div ref={buy} className="mt-8"><Button size="lg" className="w-full" disabled={!ok} onClick={add}>{ok ? "Add to bag" : "Sold out"}</Button></div>
        <div className="mt-10"><ProductWords p={p} sel={sel} /></div>
      </div>
      <div className={cn("fixed inset-x-0 bottom-0 z-30 border-t border-line bg-raised px-gutter pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 lg:hidden", !bar && "hidden")} data-testid="buy-bar">
        <div className="flex items-center gap-4">
          <p className="min-w-0 flex-1 leading-tight"><span className="block font-medium">{p.name}, {formatPrice(price)}</span><span className="block truncate text-sm text-soft">{describeSelection(p, sel)}</span></p>
          <Button disabled={!ok} onClick={add} aria-label={`Add ${p.name} to bag`}>{ok ? "Add" : "Sold out"}</Button>
        </div>
      </div>
    </section>
  );
}
