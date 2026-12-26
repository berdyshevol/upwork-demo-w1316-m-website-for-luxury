"use client";
import { useRef, useState } from "react";
import { describeSelection, isAvailable, makeRef, materialOf, optionsOf, priceOf, productHref, type Product, type Selection } from "@/lib/catalog";
import { leadSrcSet } from "@/lib/renders";
import { BuyBar, BuyingRow, MetalChoice, NameLine, ringText, useBuyBar, WordChoice } from "./buying-row";
import { EnlargedStrip } from "./enlarged-strip";
import { MeasureRing } from "./measure-sheet";
import { ProductWords } from "./product-words";
import { WishButton } from "./wish-button";
import { WornWith } from "./worn-with";
import { useShop } from "./shop-provider";

/** Necklaces, earrings and rings: the page of a bracelet, with a still picture from the same renderer. */
export function ProductView({ product: p, initial }: { product: Product; initial: Selection }) {
  const { addToCart } = useShop();
  const [sel, setSel] = useState(initial);
  const buy = useRef<HTMLDivElement>(null), { hidden } = useBuyBar(buy);
  const ok = isAvailable(p, sel), price = priceOf(p, sel), label = ok ? "Add to bag" : "Sold out";
  const choose = (next: Selection) => {
    setSel(next);
    window.history.replaceState(null, "", productHref(p, next)); // the variant can be shared and survives a reload
  };
  const add = () => addToCart([makeRef(p, sel)]);

  const length = optionsOf(p).find((o) => o.id === "length")?.values.find((v) => v.id === sel.length), ring = p.options.ring as string[] | undefined;
  const reading = length ? `${length.label}, ${length.hint}` : ring ? `US ${sel.ring!.slice(2)}, ${ringText(sel.ring!)}` : "Sold as a pair";
  return (
    <div className="pdp">
      <section aria-label={p.name}>
        <div className="relative">
          <div className="px-gutter pb-3 pt-4 lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:mx-auto lg:max-w-shop lg:pt-6 xl:pt-[min(5vh,3rem)]">
            <NameLine className="max-w-[9ch] lg:text-[clamp(3.5rem,6.4vw,5.75rem)]" heart={<WishButton slug={p.slug} name={p.name} />}>{p.name}</NameLine>
            <p data-testid="product-material" className="mt-1 text-soft lg:max-w-[24ch] xl:mt-4 xl:text-lg">{materialOf(p, sel)}</p>
          </div>
          <div data-testid="product-hero-image" className="stage h-[var(--stage)] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={leadSrcSet(p, sel).split(" ")[0]} srcSet={leadSrcSet(p, sel)} sizes="(min-width: 1024px) 62vw, 60vw" alt={`${p.name}, ${materialOf(p, sel)}`} width={960} height={720} fetchPriority="high" className="foot-fade mx-auto h-full w-full max-w-[42rem] object-cover lg:ml-[36%] lg:mr-0 lg:w-[62%] lg:max-w-none" />
          </div>
        </div>
        <BuyingRow
          reading={reading} price={price} label={label} disabled={!ok} onBuy={add} buy={buy}
          control={length
            ? <WordChoice product={p} option="length" sel={sel} onChange={choose} />
            : ring && <WordChoice product={p} option="ring" sel={sel} onChange={choose} aside={<MeasureRing size={sel.ring!} offered={ring} onUse={(id) => choose({ ...sel, ring: id })} />} />}
          metals={<MetalChoice product={p} sel={sel} onChange={choose} />}
        />
      </section>
      <EnlargedStrip product={p} sel={sel} />
      <ProductWords p={p} sel={sel} ok={ok} />
      <WornWith product={p} finish={sel.finish} />
      <BuyBar show={hidden} price={price} about={[p.name, describeSelection(p, sel).split(", ").slice(1).join(", ")].filter(Boolean).join(", ")} label={label} name={ok ? `Add ${p.name} to bag` : undefined} disabled={!ok} onBuy={add} />
    </div>
  );
}
