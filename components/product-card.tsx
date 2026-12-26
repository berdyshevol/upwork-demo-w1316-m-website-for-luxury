"use client";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { completeSelection, formatPrice, isAvailable, makeRef, materialOf, optionsOf, priceOf, priceRange, productHref, type Product, type Selection } from "@/lib/catalog";
import { BEADS, type BeadId } from "@/lib/beads";
import { fitFor, inSize } from "@/lib/wrist";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ProductPicture } from "./picture";
import { OptionPicker, Swatch } from "./option-picker";
import { WishButton } from "./wish-button";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

/** One card per design. The metal swatches change the picture, the price and the link; a saved wrist
 *  turns "from" into the price of the visitor's own size. */
export function ProductCard({ p, related = false, finish }: { p: Product; related?: boolean; finish?: string }) {
  const { wrist } = useShop();
  const t = (id: string) => (related ? `related-${id}` : `product-${id}`);
  const [sel, setSel] = useState<Selection>(() => completeSelection(p, { finish }));
  useEffect(() => setSel(completeSelection(p, { finish })), [p, finish]);
  const finishes = optionsOf(p).find((o) => o.id === "finish")?.values ?? [];
  const fit = wrist !== null && p.options.size ? fitFor(p, wrist) : null;
  const mine = inSize(p, sel, wrist);
  const { min, max } = fit ? { min: priceOf(p, mine), max: priceOf(p, mine) } : priceRange(p, sel.finish ? { finish: sel.finish } : {});
  const soldOut = p.soldOut === true, canAdd = fit ? fit.size !== null && isAvailable(p, mine) : !soldOut;
  const size = !fit || soldOut ? "" : fit.size === null ? `Not made in ${fit.wanted.label}` : !isAvailable(p, mine) ? `Sold out in ${fit.label}` : fit.loose ? `${fit.label}, a loose fit` : `Your size, ${fit.label}`;
  const name = useId();
  return (
    <article data-testid={related ? "related-card" : "product-card"} className="relative">
      <Link href={productHref(p, sel.finish ? { finish: sel.finish } : {})} className="block">
        <div data-testid={t("image")}><ProductPicture product={p} sel={sel} decorative className={cn(soldOut && "opacity-60")} /></div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h3 data-testid={t("name")} className="font-serif text-name font-normal">{p.name}</h3>
          <p>{soldOut ? <span className="text-soft">Sold out</span> : <>{min !== max && <span className="text-soft">from </span>}<span data-testid={t("price")}>{formatPrice(min)}</span></>}</p>
        </div>
        <p data-testid={t("material")} className="mt-0.5 text-sm text-soft">{materialOf(p, sel)}</p>
        {size && <p data-testid="card-size" className="mt-0.5 text-sm">{size}</p>}
      </Link>
      <WishButton slug={p.slug} name={p.name} className="absolute -right-2 top-0" />
      <div className="mt-1 flex min-h-11 items-center justify-between gap-2">
        {finishes.length > 1 ? (
          <fieldset className="-ml-1 flex">
            <legend className="sr-only">Metal for {p.name}</legend>
            {finishes.map((f) => (
              <label key={f.id} title={f.label} className="flex h-11 w-7 cursor-pointer items-center justify-center sm:w-8">
                <input type="radio" name={name} checked={sel.finish === f.id} onChange={() => setSel({ ...sel, finish: f.id })} className="peer sr-only" aria-label={BEADS[f.id as BeadId].label} />
                <Swatch finish={f.id} className="ring-offset-2 ring-offset-page peer-checked:ring-1 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-ink" />
              </label>
            ))}
          </fieldset>
        ) : <span />}
        {canAdd && <QuickAdd p={p} start={mine} direct={!!fit && optionsOf(p).every((o) => o.id === "finish" || o.id === "size")} />}
      </div>
    </article>
  );
}

/** With a saved wrist nothing is left to ask, so one press adds the piece. Otherwise it asks. */
function QuickAdd({ p, start, direct }: { p: Product; start: Selection; direct: boolean }) {
  const { addToCart, wrist } = useShop();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(start);
  const id = useId();
  const ok = isAvailable(p, sel);
  const look = "link min-h-11 whitespace-nowrap text-sm";
  if (direct) return <button className={look} aria-label={`Quick add ${p.name} in ${fitFor(p, wrist!).label}`} onClick={() => addToCart([makeRef(p, start)])}>Quick add</button>;
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setSel(start); }}>
      <DialogTrigger className={look} aria-label={`Quick add ${p.name}`}>Quick add</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogTitle className="pr-12 font-serif text-3xl">{p.name}</DialogTitle>
        <DialogDescription className="mt-1 text-soft">{materialOf(p, sel)}</DialogDescription>
        <div className="mt-6"><OptionPicker product={p} sel={sel} onChange={setSel} idPrefix={id} /></div>
        <Button size="lg" className="mt-8 w-full" disabled={!ok} onClick={() => { setOpen(false); addToCart([makeRef(p, sel)]); }}>
          {ok ? `Add to bag, ${formatPrice(priceOf(p, sel))}` : "Sold out in this choice"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
