"use client";
import Link from "next/link";
import { useState } from "react";
import { itemsOf, totalOf, type Bundle } from "@/lib/bundles";
import { formatPrice, getProduct, makeRef, materialOf, priceOf, productHref, PRODUCTS, withOptions } from "@/lib/catalog";
import { SIZE_CHART } from "@/lib/options";
import { Button, buttonClass } from "@/components/ui/button";
import { piecesFor } from "./bundle-card";
import { ProductPicture, SetPicture } from "./picture";
import { OptionSelects } from "./option-picker";
import { useShop } from "./shop-provider";

/** A ready-made set: every piece is shown, priced, linked and can be changed. */
export function BundleView({ bundle }: { bundle: Bundle }) {
  const { addToCart, wrist } = useShop();
  const [refs, setRefs] = useState(() => piecesFor(bundle, wrist));
  const items = itemsOf(refs), first = itemsOf(bundle.pieces);
  const change = (i: number, ref: string) => setRefs(refs.map((r, k) => (k === i ? ref : r)));
  const allOk = items.every((i) => i.available);
  const sizes = new Set(items.flatMap((i) => (i.sel.size ? [i.sel.size] : [])));
  const changed = items.some((it, i) => it.product.slug !== first[i].product.slug || it.sel.finish !== first[i].sel.finish || it.sel.initial !== first[i].sel.initial);
  const field = "h-11 rounded border border-edge bg-transparent px-3";

  return (
    <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12">
      <div className="lg:sticky lg:top-24 lg:col-span-7 lg:h-fit">
        <SetPicture bundle={bundle} eager sizes="(min-width: 1024px) 55vw, 90vw" className="mx-auto lg:max-h-[72vh]" />
        <p className="text-sm text-soft">{changed ? "The picture shows the set as we put it together. Your changes are in the list." : "Drawn to scale by us, not photographed."}</p>
      </div>
      <div className="lg:col-span-5">
        <h1 className="lg:text-[4rem]">{bundle.name}</h1>
        <p className="mt-4 max-w-prose text-lg text-soft">{bundle.description}</p>
        <p className="mt-5 text-read font-medium"><span data-testid="bundle-total">{formatPrice(totalOf(refs))}</span> <span className="font-normal text-soft">for {items.length} pieces</span></p>
        <label className="mt-6 flex flex-wrap items-center gap-3">
          Size for every bracelet
          <select value={sizes.size === 1 ? [...sizes][0] : ""} onChange={(e) => setRefs(refs.map((r) => withOptions(r, { size: e.target.value })))} className={field}>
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
                  <span>{it.available ? formatPrice(it.price) : "Sold out"}</span>
                </div>
                <p className="text-sm text-soft">{materialOf(it.product, it.sel)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <OptionSelects product={it.product} sel={it.sel} label={`piece ${i + 1}, ${it.product.name}`} onChange={(sel) => change(i, makeRef(it.product, sel))} />
                  <select aria-label={`Swap piece ${i + 1}, ${it.product.name}`} value="" onChange={(e) => change(i, makeRef(getProduct(e.target.value)!, it.sel))} className={`${field} text-sm`}>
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
          <Button size="lg" disabled={!allOk} onClick={() => addToCart(refs)}>{allOk ? "Add all to bag" : "One piece is sold out in that choice"}</Button>
          {bundle.kind === "stack" && <Link prefetch={false} href={`/stack?items=${refs.join(",")}`} className={buttonClass("outline")}>Open in the stack builder</Link>}
        </div>
      </div>
    </div>
  );
}
