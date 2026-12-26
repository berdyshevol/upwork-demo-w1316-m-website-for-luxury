"use client";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { completeSelection, formatPrice, isAvailable, makeRef, materialOf, optionsOf, priceOf, productHref, type Product, type Selection } from "@/lib/catalog";
import { BEADS, type BeadId } from "@/lib/beads";
import { offerOf } from "@/lib/offer";
import { fitFor } from "@/lib/wrist";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button, buttonClass } from "@/components/ui/button";
import { ProductPicture } from "./picture";
import { OptionPicker, Swatch } from "./option-picker";
import { WishButton } from "./wish-button";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

/** One card per design. The metal swatches change the picture, the price and the link; a saved wrist
 *  turns "from" into the price of the visitor's own size, unless the piece is a gift for somebody else. */
export function ProductCard({ p, related = false, gift = false, finish }: { p: Product; related?: boolean; /** Not for the visitor's own wrist: always ask for the size. */ gift?: boolean; finish?: string }) {
  const { wrist } = useShop();
  const t = (id: string) => (related ? `related-${id}` : `product-${id}`);
  const [sel, setSel] = useState<Selection>(() => completeSelection(p, { finish }));
  useEffect(() => setSel(completeSelection(p, { finish })), [p, finish]);
  const finishes = optionsOf(p).find((o) => o.id === "finish")?.values ?? [];
  const o = offerOf(p, sel, gift ? null : wrist);
  const name = useId();
  return (
    <article data-testid={related ? "related-card" : "product-card"} className="relative flex h-full flex-col">
      <Link href={productHref(p, sel.finish ? { finish: sel.finish } : {})} className="block">
        <div data-testid={t("image")}><ProductPicture product={p} sel={sel} decorative className={cn(o.soldOut && "opacity-60")} /></div>
        <div className="sm:flex sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-4">
          <h3 data-testid={t("name")} className="font-serif text-name font-normal">{p.name}</h3>
          <p>{o.soldOut ? <span className="text-soft">Sold out</span> : <>{o.from && <span className="text-soft">from </span>}<span data-testid={t("price")}>{formatPrice(o.price)}</span></>}</p>
        </div>
        <p data-testid={t("material")} className="mt-0.5 text-sm text-soft max-sm:min-h-[2.625rem]">{materialOf(p, sel)}</p>
        {o.size && <p data-testid="card-size" className="mt-0.5 text-sm">{o.size}</p>}
      </Link>
      <WishButton slug={p.slug} name={p.name} className="absolute -right-2 top-0" />
      <div className="mt-auto flex min-h-11 flex-wrap items-center justify-between gap-2 pt-2">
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
        {o.canAdd && <QuickAdd p={p} start={o.sel} direct={o.sized && optionsOf(p).every((x) => x.id === "finish" || x.id === "size")} gift={gift} />}
      </div>
    </article>
  );
}

/** With a saved wrist nothing is left to ask, so one press adds the piece. Otherwise it asks. */
function QuickAdd({ p, start, direct, gift }: { p: Product; start: Selection; direct: boolean; gift: boolean }) {
  const { addToCart, wrist } = useShop();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(start);
  const id = useId();
  const ok = isAvailable(p, sel);
  const look = buttonClass("outline", "md", "px-4");
  if (direct) return <button className={look} aria-label={`Quick add ${p.name} in ${fitFor(p, wrist!).label}`} onClick={() => addToCart([makeRef(p, start)])}>Add</button>;
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setSel(start); }}>
      <DialogTrigger className={look} aria-label={`Quick add ${p.name}`}>Add</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogTitle className="pr-12 font-serif text-3xl">{p.name}</DialogTitle>
        <DialogDescription className="mt-1 text-soft">{materialOf(p, sel)}</DialogDescription>
        {gift && p.options.size && <p className="mt-6 text-read font-medium">Which size?</p>}
        <div className={gift ? "mt-4" : "mt-6"}><OptionPicker product={p} sel={sel} onChange={setSel} idPrefix={id} /></div>
        <Button size="lg" className="mt-8 w-full" disabled={!ok} onClick={() => { setOpen(false); addToCart([makeRef(p, sel)]); }}>
          {ok ? `Add to bag, ${formatPrice(priceOf(p, sel))}` : "Sold out in this choice"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
