"use client";
import Link from "next/link";
import { useState } from "react";
import { itemsOf, totalOf, type Bundle } from "@/lib/bundles";
import { formatPrice, getProduct, makeRef, materialOf, priceOf, productHref, PRODUCTS } from "@/lib/catalog";
import { addLabel, setFor, sizePiece, type SizedPiece } from "@/lib/offer";
import { SIZE_CHART } from "@/lib/options";
import { offeredSizes, sizeOfWrist, wristOfSize } from "@/lib/wrist";
import { Button, buttonClass } from "@/components/ui/button";
import { wristFor } from "./bundle-card";
import { ProductPicture, SetPicture } from "./picture";
import { OptionSelects } from "./option-picker";
import { useShop } from "./shop-provider";

/** A ready-made set: every piece is shown, priced, linked and can be changed. A piece that is not
 *  made in the visitor's size stays in the list, says so, and is left out of the price. */
export function BundleView({ bundle }: { bundle: Bundle }) {
  const { addToCart, wrist } = useShop();
  const mine = wristFor(bundle, wrist);
  const [pieces, setPieces] = useState<SizedPiece[]>(() => setFor(bundle.pieces, mine).pieces);
  const [asked, setAsked] = useState<string>(() => (mine === null ? "" : sizeOfWrist(mine).id));
  const items = itemsOf(pieces.map((x) => x.ref)), first = itemsOf(bundle.pieces);
  const put = (i: number, next: SizedPiece) => setPieces(pieces.map((r, k) => (k === i ? next : r)));
  const resize = (id: string) => { setAsked(id); setPieces(pieces.map((r) => sizePiece(r.ref, wristOfSize(id)))); };
  const here = items.filter((_, i) => !pieces[i].missing), refs = here.map((i) => i.ref);
  const allOk = here.every((i) => i.available), part = here.length < items.length;
  const sizes = new Set(items.flatMap((i, k) => (i.sel.size ? [pieces[k].missing || pieces[k].note ? asked : i.sel.size] : [])));
  const changed = items.some((it, i) => it.product.slug !== first[i].product.slug || it.sel.finish !== first[i].sel.finish || it.sel.initial !== first[i].sel.initial);
  // A new piece takes the size the old one had, or was meant to have.
  const swap = (i: number, slug: string): SizedPiece => {
    const q = getProduct(slug)!, old = items[i].sel, size = pieces[i].missing || pieces[i].note ? asked : old.size;
    return size && q.options.size ? sizePiece(makeRef(q, old), wristOfSize(size)) : { ref: makeRef(q, old), note: "" };
  };
  const field = "h-11 rounded border border-edge bg-transparent px-3";

  return (
    <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12">
      <div className="lg:sticky lg:top-20 lg:col-span-7 lg:h-fit">
        <SetPicture bundle={bundle} eager sizes="(min-width: 1024px) 55vw, 90vw" className="mx-auto lg:max-h-[72vh]" />
        <p className="text-sm text-soft">{changed ? "The picture shows the set as we put it together. Your changes are in the list." : "Drawn to scale by us, not photographed."}</p>
      </div>
      <div className="lg:col-span-5">
        <h1 className="lg:text-[4rem]">{bundle.name}</h1>
        <p className="mt-4 max-w-prose text-lg text-soft">{bundle.description}</p>
        <p className="mt-5 text-read font-medium"><span data-testid="bundle-total">{formatPrice(totalOf(refs))}</span> <span className="font-normal text-soft">for {part ? `${here.length} of ${items.length}` : items.length} pieces</span></p>
        <label className="mt-6 flex flex-wrap items-center gap-3">
          Size for every bracelet
          <select value={sizes.size === 1 ? [...sizes][0] : ""} onChange={(e) => resize(e.target.value)} className={field}>
            {sizes.size !== 1 && <option value="" disabled>Mixed</option>}
            {SIZE_CHART.map((s) => <option key={s.id} value={s.id}>{s.label}, wrist {s.wristFrom} to {s.wristTo} in</option>)}
          </select>
        </label>
        <ol className="mt-6 divide-y divide-line border-y border-line">
          {items.map((it, i) => (
            <li key={i} data-testid="bundle-piece" className="flex gap-4 py-4">
              <Link href={productHref(it.product, it.sel)} aria-label={it.product.name} className="w-20 shrink-0"><ProductPicture product={it.product} sel={it.sel} decorative sizes="80px" /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <Link href={productHref(it.product, it.sel)} className="font-serif text-name hover:underline hover:decoration-edge hover:underline-offset-4">{it.product.name}</Link>
                  <span>{pieces[i].missing ? <span className="text-soft">Left out</span> : it.available ? formatPrice(it.price) : "Sold out"}</span>
                </div>
                <p className="text-sm text-soft">{materialOf(it.product, it.sel)}</p>
                {pieces[i].note && <p data-testid="piece-note" className="text-sm">{pieces[i].note}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  <OptionSelects product={it.product} sel={it.sel} label={`piece ${i + 1}, ${it.product.name}`} skip={pieces[i].missing ? ["size"] : []} onChange={(sel) => put(i, pieces[i].missing ? { ...pieces[i], ref: makeRef(it.product, sel) } : { ref: makeRef(it.product, sel), note: "" })} />
                  {pieces[i].missing && (
                    <select aria-label={`Size for piece ${i + 1}, ${it.product.name}`} value="" onChange={(e) => put(i, { ref: makeRef(it.product, { ...it.sel, size: e.target.value }), note: "" })} className={`${field} text-sm`}>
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
          <Button size="lg" disabled={!allOk || !refs.length} onClick={() => addToCart(refs)}>{!allOk ? "One piece is sold out in that choice" : part ? `${addLabel(refs.length, items.length)}, ${formatPrice(totalOf(refs))}` : "Add all to bag"}</Button>
          {bundle.kind === "stack" && <Link prefetch={false} href={`/stack?items=${refs.join(",")}`} className={buttonClass("outline")}>Open {part && `these ${refs.length} `}in the stack builder</Link>}
        </div>
      </div>
    </div>
  );
}
