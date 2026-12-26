"use client";
import Link from "next/link";
import { bundleHref, itemsOf, totalOf, type Bundle } from "@/lib/bundles";
import { formatPrice } from "@/lib/catalog";
import { setFor } from "@/lib/offer";
import { SetPicture } from "./picture";
import { useShop } from "./shop-provider";

/** Gift sets are for somebody else's wrist, so only stacks follow the visitor's own. */
export const wristFor = (b: Bundle, wrist: number | null) => (b.kind === "stack" ? wrist : null);

export function BundleCard({ b }: { b: Bundle }) {
  const { wrist } = useShop();
  const { buy, pieces, size } = setFor(b.pieces, wristFor(b, wrist));
  return (
    <Link href={bundleHref(b)} data-testid="bundle-card" className="group block">
      <SetPicture bundle={b} decorative />
      <h3 className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="font-serif text-name font-normal group-hover:underline group-hover:decoration-edge group-hover:underline-offset-4">{b.name}</span><span className="font-normal">{formatPrice(totalOf(buy))}</span></h3>
      <p className="mt-0.5 text-sm text-soft">{itemsOf(b.pieces).map((i) => i.product.name).join(", ")}</p>
      {size && <p data-testid="card-size" className="mt-0.5 text-sm">{buy.length} of {pieces.length} made in {size}</p>}
    </Link>
  );
}
