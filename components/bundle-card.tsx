import Link from "next/link";
import { bundleHref, itemsOf, totalOf, type Bundle } from "@/lib/bundles";
import { formatPrice } from "@/lib/catalog";
import { StackArt } from "./bead-art";

export function BundleCard({ b }: { b: Bundle }) {
  const items = itemsOf(b.pieces);
  return (
    <Link href={bundleHref(b)} data-testid="bundle-card" className="group block">
      <div className="aspect-[4/5] bg-linen"><StackArt items={items.filter((i) => i.product.category === "bracelets")} label={b.name} className="h-full w-full" /></div>
      <h3 className="mt-4 flex items-baseline justify-between gap-3"><span className="font-serif text-2xl group-hover:underline group-hover:underline-offset-4">{b.name}</span><span className="font-sans text-sm tracking-normal">{formatPrice(totalOf(b.pieces))}</span></h3>
      <p className="mt-1 text-sm text-taupe">{items.map((i) => i.product.name).join(", ")}</p>
    </Link>
  );
}
