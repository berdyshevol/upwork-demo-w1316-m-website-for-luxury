import Link from "next/link";
import { BeadArt } from "./bead-art";
import { formatPrice, type Bracelet } from "@/lib/catalog";

export function ProductCard({ b, related = false }: { b: Bracelet; related?: boolean }) {
  const t = (id: string) => (related ? `related-${id}` : `product-${id}`);
  return (
    <Link href={`/product/${b.slug}`} data-testid={related ? "related-card" : "product-card"} className="group block">
      <div data-testid={t("image")} className="relative aspect-[4/5] overflow-hidden bg-linen">
        <BeadArt b={b} view="ring" className="absolute inset-0 h-full w-full p-8 transition-all duration-700 group-hover:scale-105 group-hover:opacity-0" />
        <BeadArt b={b} view="line" className="absolute inset-0 h-full w-full p-8 opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
      </div>
      <div className="mt-5 flex items-baseline justify-between gap-4">
        <h3 data-testid={t("name")} className="font-serif text-2xl">{b.name}</h3>
        <span data-testid={t("price")} className="text-sm tracking-wide">{formatPrice(b.price)}</span>
      </div>
      <p data-testid={t("material")} className="mt-1 text-[11px] uppercase tracking-[0.18em] text-taupe">{b.material}</p>
    </Link>
  );
}
