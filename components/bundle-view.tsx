"use client";
import Link from "next/link";
import { useState } from "react";
import { itemsOf, totalOf, type Bundle } from "@/lib/bundles";
import { completeSelection, formatPrice, getProduct, makeRef, materialOf, priceOf, productHref, PRODUCTS } from "@/lib/catalog";
import { addLabel, setFor, sizePiece, type SizedPiece } from "@/lib/offer";
import { asksSize } from "@/lib/gifts";
import { SIZE_CHART, type OptionId } from "@/lib/options";
import { offeredSizes, sizeOfWrist, wristOfSize, type SizeId } from "@/lib/wrist";
import { Button, buttonClass } from "@/components/ui/button";
import { wristFor } from "./bundle-card";
import { ProductPicture, SetPicture } from "./picture";
import { OptionSelects } from "./option-picker";
import { useShop } from "./shop-provider";

/** A piece of the set, and the options nobody has chosen yet. */
type Piece = SizedPiece & { open?: OptionId[] };

/** A ready-made set: every piece is shown, priced, linked and can be changed. A piece that is not
 *  made in the visitor's size stays in the list, says so, and is left out of the price.
 *  A letter is asked for, never guessed; in a gift set, which is for somebody else, so is the size. */
export function BundleView({ bundle, size }: { bundle: Bundle; /** Of a gift set, from the address. */ size?: SizeId | null }) {
  const { addToCart, setGift, gift: card, wrist } = useShop();
  const gift = bundle.kind === "gift-set", asks = !gift || asksSize(bundle);
  const mine = gift ? (asks && size ? wristOfSize(size) : null) : wristFor(bundle, wrist);
  const [pieces, setPieces] = useState<Piece[]>(() => setFor(bundle.pieces, mine).pieces.map((x) => {
    const p = itemsOf([x.ref])[0].product;
    return { ...x, open: [...(p.options.initial ? ["initial" as const] : []), ...(gift && p.options.size && asks && mine === null ? ["size" as const] : [])] };
  }));
  const [asked, setAsked] = useState<string>(() => (mine === null ? "" : sizeOfWrist(mine).id));
  const items = itemsOf(pieces.map((x) => x.ref)), first = itemsOf(bundle.pieces);
  const put = (i: number, next: Piece) => setPieces(pieces.map((r, k) => (k === i ? next : r)));
  const resize = (id: string) => { setAsked(id); setPieces(pieces.map((r) => ({ ...sizePiece(r.ref, wristOfSize(id)), open: without(r.open, "size") }))); };
  const here = items.filter((_, i) => !pieces[i].missing), refs = here.map((i) => i.ref);
  const allOk = here.every((i) => i.available), part = here.length < items.length;
  const sizes = new Set(items.flatMap((i, k) => (i.sel.size ? [pieces[k].missing || pieces[k].note ? asked : i.sel.size] : [])));
  const drawn = (i: number) => completeSelection(items[i].product, items[i].sel).initial; // an A, until a letter is chosen
  const changed = items.some((it, i) => it.product.slug !== first[i].product.slug || it.sel.finish !== first[i].sel.finish || drawn(i) !== completeSelection(first[i].product, first[i].sel).initial);
  // A new piece takes the size the old one had, or was meant to have.
  const swap = (i: number, slug: string): Piece => {
    const q = getProduct(slug)!, old = items[i].sel, open: OptionId[] = [...(q.options.initial ? ["initial" as const] : []), ...(pieces[i].open?.includes("size") && q.options.size ? ["size" as const] : [])], size = pieces[i].missing || pieces[i].note ? asked : old.size;
    return { ...(size && q.options.size ? sizePiece(makeRef(q, old), wristOfSize(size)) : { ref: makeRef(q, old), note: "" }), open };
  };
  // What is still open, in the order it is asked for.
  const missing = (["initial", "size"] as const).find((id) => pieces.some((x) => x.open?.includes(id)));
  const noSize = pieces.some((x) => x.open?.includes("size")), waiting = pieces.findIndex((x) => x.open?.includes("initial")), letter = waiting >= 0 && !changed ? drawn(waiting) : "";
  const total = totalOf(refs), from = noSize && SIZE_CHART.some((s) => totalOf(refs.map((r) => sizePiece(r, wristOfSize(s.id)).ref)) > total);
  const add = () => { if (addToCart(refs) && gift) setGift({ ...card, wrap: true }); };
  const field = "h-11 rounded border border-edge bg-transparent px-3";

  return (
    <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12">
      <div className="lg:sticky lg:top-20 lg:col-span-7 lg:h-fit">
        <SetPicture bundle={bundle} eager sizes="(min-width: 1024px) 55vw, 90vw" className="mx-auto lg:max-h-[72vh]" />
        <p className="text-sm text-soft">{letter ? `Shown with the letter ${letter}. Drawn to scale by us, not photographed.` : changed ? "The picture shows the set as we put it together. Your changes are in the list." : "Drawn to scale by us, not photographed."}</p>
      </div>
      <div className="lg:col-span-5">
        <h1 className="lg:text-[4rem]">{bundle.name}</h1>
        <p className="mt-4 max-w-prose text-lg text-soft">{bundle.description}</p>
        <p className="mt-5 text-read font-medium">{from && <span className="font-normal text-soft">from </span>}<span data-testid="bundle-total">{formatPrice(total)}</span> <span className="font-normal text-soft">for {part ? `${here.length} of ${items.length}` : items.length} pieces</span></p>
        {asks && <label className="mt-6 flex flex-wrap items-center gap-3">
          {gift ? "Bracelet size" : "Size for every bracelet"}
          <select value={sizes.size === 1 && !noSize ? [...sizes][0] : ""} onChange={(e) => resize(e.target.value)} className={field}>
            {(sizes.size !== 1 || noSize) && <option value="" disabled>{noSize ? "Choose" : "Mixed"}</option>}
            {SIZE_CHART.map((s) => <option key={s.id} value={s.id}>{s.label}, wrist {s.wristFrom} to {s.wristTo} in</option>)}
          </select>
        </label>}
        <ol className="mt-6 divide-y divide-line border-y border-line">
          {items.map((it, i) => (
            <li key={i} data-testid="bundle-piece" className="flex gap-4 py-4">
              <Link href={productHref(it.product, it.sel)} aria-label={it.product.name} className="w-20 shrink-0"><ProductPicture product={it.product} sel={it.sel} decorative sizes="80px" /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <Link href={productHref(it.product, it.sel)} className="-my-2.5 py-2.5 font-serif text-name hover:underline hover:decoration-edge hover:underline-offset-4">{it.product.name}</Link>
                  <span>{pieces[i].missing ? <span className="text-soft">Left out</span> : it.available ? formatPrice(it.price) : "Sold out"}</span>
                </div>
                <p className="text-sm text-soft">{materialOf(it.product, it.sel)}</p>
                {pieces[i].note && <p data-testid="piece-note" className="text-sm">{pieces[i].note}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  <OptionSelects product={it.product} sel={it.sel} label={`piece ${i + 1}, ${it.product.name}`} skip={pieces[i].missing ? ["size"] : []} open={pieces[i].open} onChange={(sel, id) => put(i, { ...(pieces[i].missing ? pieces[i] : { note: "" }), ref: makeRef(it.product, sel), open: without(pieces[i].open, id) })} />
                  {pieces[i].missing && (
                    <select aria-label={`Size for piece ${i + 1}, ${it.product.name}`} value="" onChange={(e) => put(i, { ref: makeRef(it.product, { ...it.sel, size: e.target.value }), note: "", open: pieces[i].open })} className={`${field} text-sm`}>
                      <option value="" disabled>{pieces[i].missing}, not made</option>
                      {offeredSizes(it.product).map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
                    </select>
                  )}
                  <select aria-label={`Swap piece ${i + 1}, ${it.product.name}`} value="" onChange={(e) => put(i, swap(i, e.target.value))} className={`${field} text-sm`}>
                    <option value="" disabled>Swap for…</option>
                    {PRODUCTS.filter((p) => p.category === it.product.category && p.slug !== it.product.slug && p.soldOut !== true).map((p) => (
                      <option key={p.slug} value={p.slug}>{p.name}, {formatPrice(priceOf(p, it.sel))}</option>
                    ))}
                  </select>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-col gap-3">
          <Button size="lg" disabled={!allOk || !refs.length || !!missing} onClick={add}>
            {!allOk ? "One piece is sold out in that choice" : missing ? `Choose a ${missing === "initial" ? "letter" : "size"}` : part ? `${addLabel(refs.length, items.length)}, ${formatPrice(total)}` : gift ? `Add ${refs.length === 2 ? "both" : `all ${refs.length}`} to bag, ${formatPrice(total)}` : "Add all to bag"}
          </Button>
          {gift && <p className="text-sm text-soft">The order will be gift wrapped, with no prices on the slip. <Link href="/gifts" className="link whitespace-nowrap py-3.5 text-ink">Write the card</Link></p>}
          {bundle.kind === "stack" && <Link prefetch={false} href={`/stack?items=${refs.join(",")}`} className={buttonClass("outline")}>Open {part && `these ${refs.length} `}in the stack builder</Link>}
        </div>
      </div>
    </div>
  );
}
const without = (open: OptionId[] = [], id: OptionId) => open.filter((x) => x !== id);
