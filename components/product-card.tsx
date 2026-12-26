"use client";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { completeSelection, formatPrice, isAvailable, makeRef, materialOf, optionsOf, priceOf, priceRange, productHref, type Product, type Selection } from "@/lib/catalog";
import { BEADS, type BeadId } from "@/lib/beads";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ProductArt } from "./bead-art";
import { OptionPicker, Swatch } from "./option-picker";
import { WishButton } from "./wish-button";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

/** One card per design. The metal swatches change the picture, the price and the link. */
export function ProductCard({ p, related = false, finish }: { p: Product; related?: boolean; finish?: string }) {
  const t = (id: string) => (related ? `related-${id}` : `product-${id}`);
  const [sel, setSel] = useState<Selection>(() => completeSelection(p, { finish }));
  useEffect(() => setSel(completeSelection(p, { finish })), [p, finish]);
  const finishes = optionsOf(p).find((o) => o.id === "finish")?.values ?? [];
  const { min, max } = priceRange(p, sel.finish ? { finish: sel.finish } : {});
  const soldOut = p.soldOut === true;
  const name = useId();
  return (
    <article data-testid={related ? "related-card" : "product-card"} className="group relative">
      <Link href={productHref(p, sel.finish ? { finish: sel.finish } : {})} className="block">
        <div data-testid={t("image")} className="relative aspect-[4/5] overflow-hidden bg-linen">
          <ProductArt product={p} sel={sel} decorative className={cn("absolute inset-0 h-full w-full p-8", soldOut && "opacity-60")} />
          {soldOut && <span className="absolute bottom-3 left-3 bg-ivory px-3 py-1 text-xs">Sold out</span>}
        </div>
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4">
          <h3 data-testid={t("name")} className="font-serif text-2xl">{p.name}</h3>
          <p className="text-sm">
            {min !== max && <span className="text-taupe">from </span>}
            <span data-testid={t("price")}>{formatPrice(min)}</span>
          </p>
        </div>
        <p data-testid={t("material")} className="mt-1 text-sm text-taupe">{materialOf(p, sel)}</p>
      </Link>
      <WishButton slug={p.slug} name={p.name} className="absolute right-2 top-2" />
      <div className="mt-2 flex min-h-11 items-center justify-between gap-2">
        {finishes.length > 1 ? (
          <fieldset className="flex">
            <legend className="sr-only">Metal for {p.name}</legend>
            {finishes.map((f) => (
              <label key={f.id} title={f.label} className="flex h-11 w-7 cursor-pointer sm:w-8 items-center justify-center">
                <input type="radio" name={name} checked={sel.finish === f.id} onChange={() => setSel({ ...sel, finish: f.id })} className="peer sr-only" aria-label={BEADS[f.id as BeadId].label} />
                <Swatch finish={f.id} className="ring-offset-2 ring-offset-ivory peer-checked:ring-1 peer-checked:ring-espresso peer-focus-visible:ring-2 peer-focus-visible:ring-espresso" />
              </label>
            ))}
          </fieldset>
        ) : <span />}
        {!soldOut && <QuickAdd p={p} start={sel} />}
      </div>
    </article>
  );
}

function QuickAdd({ p, start }: { p: Product; start: Selection }) {
  const { addToCart } = useShop();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(start);
  const id = useId();
  const ok = isAvailable(p, sel);
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setSel(start); }}>
      <DialogTrigger className="min-h-11 whitespace-nowrap text-sm underline decoration-espresso/30 underline-offset-4 hover:decoration-espresso" aria-label={`Quick add ${p.name}`}>
        Quick add
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogTitle className="font-serif text-3xl">{p.name}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-taupe">{materialOf(p, sel)}</DialogDescription>
        <div className="mt-6"><OptionPicker product={p} sel={sel} onChange={setSel} idPrefix={id} /></div>
        <Button size="lg" className="mt-8 w-full" disabled={!ok} onClick={() => { setOpen(false); addToCart([makeRef(p, sel)]); }}>
          {ok ? `Add to cart, ${formatPrice(priceOf(p, sel))}` : "Sold out in this choice"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
