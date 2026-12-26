import type { Metadata } from "next";
import { BRACELETS } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";

export const metadata: Metadata = { title: "Shop the collection — Elevé" };

export default function Shop() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
      <p className="eyebrow">The collection</p>
      <h1 className="mt-4 text-5xl sm:text-6xl">Every bracelet, made to stack</h1>
      <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-taupe">
        Nine strands in gold-filled, pearl and natural stone. Start with one anchor, add texture, finish with colour.
      </p>
      <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-3">
        {BRACELETS.map((b) => (
          <ProductCard key={b.slug} b={b} />
        ))}
      </div>
    </section>
  );
}
