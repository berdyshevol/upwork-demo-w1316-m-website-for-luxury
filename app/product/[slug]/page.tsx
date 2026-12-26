import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BRACELETS, formatPrice, getBracelet } from "@/lib/catalog";
import { ProductGallery } from "@/components/product-gallery";
import { AddToStackButton } from "@/components/add-to-stack-button";
import { ProductCard } from "@/components/product-card";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = getBracelet((await params).slug);
  return { title: b ? `${b.name} — Elevé` : "Not found — Elevé", description: b?.material };
}

export default async function ProductPage({ params }: Props) {
  const b = getBracelet((await params).slug);
  if (!b) notFound();
  const pairs = BRACELETS.filter((x) => x.slug !== b.slug).slice(0, 3);
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 md:grid-cols-[1.15fr_1fr] md:gap-16 md:py-16">
        <ProductGallery b={b} />
        <div className="md:pt-6">
          <Link href="/shop" className="eyebrow hover:text-espresso">← The collection</Link>
          <h1 className="mt-6 text-5xl sm:text-6xl">{b.name}</h1>
          <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-taupe">{b.material}</p>
          <p data-testid="product-price" className="mt-6 font-serif text-3xl">{formatPrice(b.price)}</p>
          <div className="rule mt-8" />
          <p data-testid="product-description" className="mt-8 text-[15px] leading-[1.85] text-espresso/80">{b.description}</p>
          <dl className="mt-8 grid grid-cols-2 gap-4 border-y border-sand/70 py-6 text-sm">
            <div><dt className="eyebrow">Bead</dt><dd className="mt-1">{b.beadSize}mm</dd></div>
            <div><dt className="eyebrow">Fit</dt><dd className="mt-1">Stretch, 6.5&Prime; standard</dd></div>
          </dl>
          <div className="mt-8">
            <AddToStackButton slug={b.slug} name={b.name} />
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <h2 className="text-3xl sm:text-4xl">Stacks beautifully with</h2>
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-3">
          {pairs.map((p) => (
            <ProductCard key={p.slug} b={p} related />
          ))}
        </div>
      </section>
    </>
  );
}
