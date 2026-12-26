import Link from "next/link";
import { CATEGORIES, CATEGORY_IDS, FEATURED, formatPrice, getProduct, PRODUCTS } from "@/lib/catalog";
import { GIFT_SETS, STACKS, totalOf } from "@/lib/bundles";
import { homeSeen } from "@/lib/store";
import { HomeStage } from "@/components/home-stage";
import { ProductCard } from "@/components/product-card";
import { BundleCard } from "@/components/bundle-card";
import { ProductPicture } from "@/components/picture";
import { WhenNear } from "@/components/when-near";

export default async function Home() {
  const wide = "mx-auto max-w-shop px-gutter";
  const row = "mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 lg:grid-cols-4";
  return (
    <>
      <HomeStage seen={await homeSeen()} />

      <section className={`${wide} pt-20 lg:pt-28`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2>Where a stack begins</h2>
          <Link href="/shop" className="link inline-flex min-h-11 items-center">All {PRODUCTS.length} pieces</Link>
        </div>
        <div className={row}>{FEATURED.map((s) => <ProductCard key={s} p={getProduct(s)!} />)}</div>
      </section>

      <section className={`${wide} pt-20 lg:pt-28`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2>Stacks, already decided</h2>
          <Link href="/stacks" className="link inline-flex min-h-11 items-center">All stacks</Link>
        </div>
        <div className={row}>{STACKS.map((b) => <BundleCard key={b.slug} b={b} far />)}</div>
      </section>

      <section className={`${wide} grid gap-x-12 gap-y-6 pt-20 lg:grid-cols-12 lg:pt-28`}>
        <div className="lg:col-span-4">
          <h2>The same strands, longer and smaller</h2>
          <p className="mt-3 max-w-[40ch] text-soft">Necklaces, earrings and rings repeat the beads of the bracelets, so everything can be worn together.</p>
          <p className="mt-6 max-w-[40ch]">Giving it to someone? Gift sets start at {formatPrice(Math.min(...GIFT_SETS.map((b) => totalOf(b.pieces))))}, with a card in your own words. <Link href="/gifts" className="link">See gift ideas</Link></p>
        </div>
        <ul className="grid grid-cols-3 gap-4 sm:gap-8 lg:col-span-8">
          {CATEGORY_IDS.filter((id) => id !== "bracelets").map((id) => (
            <li key={id}>
              <Link href={`/shop/${id}`} className="group block">
                <WhenNear className="aspect-[6/5]"><ProductPicture product={PRODUCTS.find((p) => p.category === id)!} decorative sizes="(min-width: 1024px) 20vw, 30vw" /></WhenNear>
                <span className="font-serif text-lg group-hover:underline group-hover:decoration-edge group-hover:underline-offset-4 sm:text-name">{CATEGORIES[id].label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
