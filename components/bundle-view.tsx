"use client";
import Link from "next/link";
import { useState } from "react";
import { itemsOf, totalOf, type Bundle } from "@/lib/bundles";
import { formatPrice, getProduct, makeRef, materialOf, priceOf, productHref, PRODUCTS, withOptions } from "@/lib/catalog";
import { SIZE_CHART } from "@/lib/options";
import { Button } from "@/components/ui/button";
import { ProductArt, StackArt } from "./bead-art";
import { OptionSelects } from "./option-picker";
import { useShop } from "./shop-provider";

/** A ready-made set: every piece is shown, priced, linked and can be changed. */
export function BundleView({ bundle }: { bundle: Bundle }) {
  const { addToCart } = useShop();
  const [refs, setRefs] = useState(bundle.pieces);
  const items = itemsOf(refs);
  const change = (i: number, ref: string) => setRefs(refs.map((r, k) => (k === i ? ref : r)));
  const allOk = items.every((i) => i.available);
  const sizes = new Set(items.flatMap((i) => (i.sel.size ? [i.sel.size] : [])));
  const bracelets = items.filter((i) => i.product.category === "bracelets");

  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-14">
      <div className="aspect-square bg-linen md:sticky md:top-28"><StackArt items={bracelets} label={`${bundle.name} on a wrist`} className="h-full w-full" /></div>
      <div>
        <h1 className="text-4xl sm:text-6xl">{bundle.name}</h1>
        <p className="mt-4 max-w-prose leading-relaxed text-taupe">{bundle.description}</p>
        <p className="mt-5 font-serif text-3xl"><span data-testid="bundle-total">{formatPrice(totalOf(refs))}</span> <span className="text-lg text-taupe">for {items.length} pieces</span></p>
        <label className="mt-6 flex items-center gap-3 text-sm">
          Size for every bracelet
          <select value={sizes.size === 1 ? [...sizes][0] : ""} onChange={(e) => setRefs(refs.map((r) => withOptions(r, { size: e.target.value })))} className="h-11 border border-espresso/30 bg-transparent px-3">
            {sizes.size !== 1 && <option value="" disabled>Mixed</option>}
            {SIZE_CHART.map((s) => <option key={s.id} value={s.id}>{s.label}, wrist {s.wristFrom} to {s.wristTo} in</option>)}
          </select>
        </label>
        <ol className="mt-6 divide-y divide-sand border-y border-sand">
          {items.map((it, i) => (
            <li key={i} data-testid="bundle-piece" className="flex gap-4 py-4">
              <Link href={productHref(it.product, it.sel)} aria-label={it.product.name} className="h-20 w-20 shrink-0 bg-linen"><ProductArt product={it.product} sel={it.sel} decorative className="h-full w-full p-1" /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <Link href={productHref(it.product, it.sel)} className="font-serif text-xl hover:underline hover:underline-offset-4">{it.product.name}</Link>
                  <span className="text-sm">{it.available ? formatPrice(it.price) : "Sold out"}</span>
                </div>
                <p className="text-sm text-taupe">{materialOf(it.product, it.sel)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <OptionSelects product={it.product} sel={it.sel} label={`piece ${i + 1}, ${it.product.name}`} onChange={(sel) => change(i, makeRef(it.product, sel))} />
                  <select aria-label={`Swap piece ${i + 1}, ${it.product.name}`} value="" onChange={(e) => change(i, makeRef(getProduct(e.target.value)!, it.sel))} className="h-10 border border-sand bg-transparent px-2 text-xs">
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
          <Button size="lg" disabled={!allOk} onClick={() => addToCart(refs)}>{allOk ? "Add all to cart" : "One piece is sold out in that choice"}</Button>
          {bundle.kind === "stack" && (
            <Link prefetch={false} href={`/stack?items=${refs.join(",")}`} className="flex h-14 items-center justify-center border border-espresso/30 hover:border-espresso">Open in the stack builder</Link>
          )}
        </div>
      </div>
    </div>
  );
}
