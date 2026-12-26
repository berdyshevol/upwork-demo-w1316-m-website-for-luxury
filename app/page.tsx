import Link from "next/link";
import { CATEGORIES, CATEGORY_IDS, FEATURED, formatPrice, getProduct, PRODUCTS } from "@/lib/catalog";
import { bundleHref, GIFT_SETS, itemsOf, STACKS, totalOf } from "@/lib/bundles";
import { ProductCard } from "@/components/product-card";
import { BundleCard } from "@/components/bundle-card";
import { ProductArt, StackArt } from "@/components/bead-art";

export default function Home() {
  const signature = STACKS[0];
  const wide = "mx-auto max-w-7xl px-5 sm:px-8";
  const more = "inline-flex min-h-11 items-center text-sm underline underline-offset-4";
  return (
    <>
      <section className={`${wide} grid items-center gap-8 pb-14 pt-8 md:grid-cols-2 md:gap-16 md:pt-12`}>
        <div>
          <h1 className="text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">Quiet gold, <em>worn in layers.</em></h1>
          <p className="mt-6 max-w-md leading-relaxed text-taupe">Beaded bracelets in gold-filled, silver, pearl and natural stone, sized to sit together. Choose a few, see them on the wrist, take the stack home.</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/stack" className="inline-flex h-14 items-center bg-espresso px-9 text-ivory hover:bg-[#3d3229]">Build your stack</Link>
            <Link href="/shop/bracelets" className="inline-flex h-14 items-center border border-espresso/30 px-9 hover:border-espresso">Shop bracelets</Link>
          </div>
        </div>
        <Link href={bundleHref(signature)} className="relative block aspect-square bg-linen">
          <StackArt items={itemsOf(signature.pieces)} label={signature.name} className="h-full w-full" />
          <span className="absolute bottom-5 left-5 font-serif text-xl">{signature.name}, {formatPrice(totalOf(signature.pieces))}</span>
        </Link>
      </section>

      <section className={`${wide} py-12`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl sm:text-5xl">Where a stack begins</h2>
          <Link href="/shop" className={more}>All {PRODUCTS.length} pieces</Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {FEATURED.map((s) => <ProductCard key={s} p={getProduct(s)!} />)}
        </div>
      </section>

      <section className={`${wide} py-12`}>
        <h2 className="text-4xl sm:text-5xl">Shop by type</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {CATEGORY_IDS.map((id) => (
            <Link key={id} href={`/shop/${id}`} className="block bg-linen">
              <ProductArt product={PRODUCTS.find((p) => p.category === id)!} decorative className="aspect-square w-full p-8" />
              <span className="block px-5 pb-5 font-serif text-2xl">{CATEGORIES[id].label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className={`${wide} py-12`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl sm:text-5xl">Stacks, already decided</h2>
          <Link href="/stacks" className={more}>All stacks</Link>
        </div>
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{STACKS.map((b) => <BundleCard key={b.slug} b={b} />)}</div>
      </section>

      <section className={`${wide} py-12`}>
        <div className="grid gap-8 bg-espresso px-6 py-14 text-ivory md:grid-cols-[1.3fr_1fr] md:px-14">
          <h2 className="text-4xl sm:text-5xl">Giving it to someone?</h2>
          <div>
            <p className="leading-relaxed text-sand">Gift sets from {formatPrice(Math.min(...GIFT_SETS.map((b) => totalOf(b.pieces))))}, ideas by person and by budget, and a card with your own words.</p>
            <Link href="/gifts" className="mt-6 inline-flex h-12 items-center border border-sand/60 px-8 hover:bg-ivory hover:text-espresso">See gift ideas</Link>
          </div>
        </div>
      </section>
    </>
  );
}
