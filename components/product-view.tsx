"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES, descriptionOf, describeSelection, formatPrice, isAvailable, makeRef, MAX_STACK, materialOf, optionsOf, priceOf, productHref, type Product, type Selection } from "@/lib/catalog";
import { MAX_QTY } from "@/lib/shop-state";
import { POLICY } from "@/lib/site";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ProductArt, VIEWS, type ImageView } from "./bead-art";
import { OptionPicker } from "./option-picker";
import { SizeGuideDialog } from "./size-guide";
import { WishButton } from "./wish-button";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

export function ProductView({ product: p, initial }: { product: Product; initial: Selection }) {
  const { addToCart, addToStack } = useShop();
  const [sel, setSel] = useState(initial);
  const [qty, setQty] = useState(1);
  const [stackNote, setStackNote] = useState<"" | "added" | "full">("");
  const ok = isAvailable(p, sel);
  const price = priceOf(p, sel);
  const ref = makeRef(p, sel);
  const sizes = optionsOf(p).find((o) => o.id === "size")?.values.map((v) => v.id);

  const choose = (next: Selection) => {
    setSel(next);
    setStackNote("");
    window.history.replaceState(null, "", productHref(p, next)); // the variant can be shared and survives a reload
  };
  const add = () => addToCart([ref], qty);

  // Phone: a bar with the price and the button, while the main button is off screen.
  const buy = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setBar(!e.isIntersecting));
    io.observe(buy.current!);
    return () => io.disconnect();
  }, []);

  return (
    <section className="mx-auto grid max-w-7xl gap-6 px-5 py-6 sm:px-8 md:grid-cols-[1.15fr_1fr] md:gap-14 md:py-12">
      <Gallery p={p} sel={sel} />
      <div>
        <nav aria-label="Breadcrumb" className="text-sm text-taupe">
          <Link href={`/shop/${p.category}`} className="inline-flex min-h-11 items-center hover:text-espresso">{CATEGORIES[p.category].label}</Link>
        </nav>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-4xl sm:text-6xl">{p.name}</h1>
          <WishButton slug={p.slug} name={p.name} className="-mr-2 shrink-0" />
        </div>
        <p data-testid="product-material" className="mt-2 text-taupe">{materialOf(p, sel)}</p>
        <p data-testid="product-price" className="mt-4 font-serif text-3xl">{formatPrice(price)}</p>

        <div className="mt-6">
          <OptionPicker product={p} sel={sel} onChange={choose} idPrefix="pdp" sizeExtra={sizes && <SizeGuideDialog offered={sizes} onPick={(size) => choose({ ...sel, size })} />} />
        </div>

        <div ref={buy} className="mt-8 flex gap-3">
          <label className="sr-only" htmlFor="qty">Quantity</label>
          <select id="qty" value={qty} onChange={(e) => setQty(Number(e.target.value))} disabled={!ok} className="h-14 w-20 border border-espresso/30 bg-transparent px-3">
            {Array.from({ length: MAX_QTY }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
          </select>
          <Button size="lg" className="flex-1" disabled={!ok} onClick={add}>{ok ? "Add to cart" : p.soldOut === true ? "Sold out" : "Sold out in this choice"}</Button>
        </div>
        {p.category === "bracelets" && ok && (
          <>
            <Button variant="outline" size="lg" className="mt-3 w-full" onClick={() => setStackNote(addToStack(ref) ? "added" : "full")}>
              Add to stack
            </Button>
            <p aria-live="polite" className="mt-3 min-h-6 text-sm text-taupe">
              {stackNote === "added" && <>Added to your stack. <Link href="/stack" className="text-espresso underline underline-offset-4">See it on the wrist</Link></>}
              {stackNote === "full" && <>Your stack already holds {MAX_STACK} bracelets. <Link href="/stack" className="text-espresso underline underline-offset-4">Edit it</Link></>}
            </p>
          </>
        )}

        <p data-testid="product-description" className="mt-6 max-w-prose leading-relaxed">{descriptionOf(p, sel)}</p>

        <div className="mt-8 divide-y divide-sand border-y border-sand">
          <Fold title="Shipping and returns">
            Leaves the studio in {POLICY.dispatch}. Standard shipping is {formatPrice(POLICY.shipping[0].price)}, free from {formatPrice(POLICY.freeShippingFrom)}. Returns within {POLICY.returnDays} days, unworn. <Link href="/shipping" className="underline underline-offset-4">Details</Link>
          </Fold>
          <Fold title="Materials and care">
            {materialOf(p, sel)}, {p.strand.size}mm beads. Put it on after perfume and cream, wipe it with a soft dry cloth, and store it flat in its pouch. <Link href="/care" className="underline underline-offset-4">How to care for each material</Link>
          </Fold>
        </div>
      </div>

      <div className={cn("fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-ivory px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:hidden", !bar && "hidden")} data-testid="buy-bar">
        <div className="flex items-center gap-4">
          <p className="min-w-0 flex-1 text-sm"><span className="block font-serif text-lg leading-tight">{p.name}, {formatPrice(price)}</span><span className="block truncate text-taupe">{describeSelection(p, sel)}</span></p>
          <Button disabled={!ok} onClick={add} aria-label={`Add ${p.name} to cart`}>{ok ? "Add" : "Sold out"}</Button>
        </div>
      </div>
    </section>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">{title}<span aria-hidden className="text-xl font-light group-open:rotate-45">+</span></summary>
      <div className="pb-5 text-sm leading-relaxed text-taupe">{children}</div>
    </details>
  );
}

const LABELS: Record<ImageView, string> = { ring: "Whole piece", line: "Laid flat", macro: "Bead detail" };

function Gallery({ p, sel }: { p: Product; sel: Selection }) {
  const [active, setActive] = useState<ImageView>("ring");
  return (
    <div className="md:sticky md:top-28 md:h-fit">
      <Dialog>
        <DialogTrigger data-testid="product-hero-image" className="block aspect-square w-full cursor-zoom-in bg-linen" aria-label={`Enlarge ${p.name}, ${LABELS[active].toLowerCase()}`}>
          <ProductArt product={p} sel={sel} view={active} className="h-full w-full p-6" />
        </DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle className="font-serif text-2xl">{p.name}, {LABELS[active].toLowerCase()}</DialogTitle>
          <ProductArt product={p} sel={sel} view={active} decorative className="mx-auto mt-4 aspect-square w-full max-w-[70vh]" />
        </DialogContent>
      </Dialog>
      <div className="mt-3 flex gap-3">
        {VIEWS.filter((v) => v !== "line" || p.category === "bracelets" || p.category === "necklaces").map((v) => (
          <button key={v} onClick={() => setActive(v)} aria-label={`Show ${LABELS[v].toLowerCase()}`} aria-pressed={active === v} className={cn("h-16 w-16 bg-linen sm:h-24 sm:w-24", active === v && "ring-1 ring-espresso")}>
            <ProductArt product={p} sel={sel} view={v} decorative className="h-full w-full p-1" />
          </button>
        ))}
      </div>
    </div>
  );
}
