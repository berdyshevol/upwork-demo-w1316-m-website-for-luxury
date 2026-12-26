"use client";
import Link from "next/link";
import { bundleHref, itemsOf, totalOf, type Bundle } from "@/lib/bundles";
import { formatPrice } from "@/lib/catalog";
import { refInSize } from "@/lib/wrist";
import { SetPicture } from "./picture";
import { useShop } from "./shop-provider";
import { WhenNear } from "./when-near";

/** Gift sets are for somebody else's wrist, so only stacks follow the visitor's own. */
export const piecesFor = (b: Bundle, wrist: number | null) => (b.kind === "stack" ? b.pieces.map((r) => refInSize(r, wrist)) : b.pieces);

export function BundleCard({ b, far = false }: { b: Bundle; /** Far below the first screen. */ far?: boolean }) {
  const { wrist } = useShop();
  return (
    <Link href={bundleHref(b)} data-testid="bundle-card" className="group block">
      {far ? <WhenNear className="aspect-[6/5]"><SetPicture bundle={b} decorative /></WhenNear> : <SetPicture bundle={b} decorative />}
      <h3 className="flex items-baseline justify-between gap-3"><span className="font-serif text-name font-normal group-hover:underline group-hover:decoration-edge group-hover:underline-offset-4">{b.name}</span><span className="font-normal">{formatPrice(totalOf(piecesFor(b, wrist)))}</span></h3>
      <p className="mt-0.5 text-sm text-soft">{itemsOf(b.pieces).map((i) => i.product.name).join(", ")}</p>
    </Link>
  );
}
