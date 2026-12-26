import Link from "next/link";
import { BRACELETS, FEATURED, getBracelet } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { StackArt } from "@/components/bead-art";

export default function Home() {
  const featured = FEATURED.map((s) => getBracelet(s)!);
  const heroStack = ["aurelia", "marisol", "celeste-lapis", "aurelia", "noir-onyx"].map((s) => getBracelet(s)!);
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 sm:px-8 md:grid-cols-2 md:gap-16 md:pt-20">
        <div>
          <p className="eyebrow">The Stacking Collection · Winter</p>
          <h1 className="mt-6 text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
            Quiet gold,<br /><em className="italic text-gold">worn in layers.</em>
          </h1>
          <p className="mt-8 max-w-md text-[15px] leading-relaxed text-taupe">
            Nine hand-strung bracelets — gold-filled, freshwater pearl and natural stone — designed to sit beautifully together.
            Build your own stack, see it come together, and ask our stylist how to wear it.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/stack" className="inline-flex h-14 items-center bg-espresso px-9 text-xs uppercase tracking-[0.2em] text-ivory transition hover:bg-[#3d3229]">
              Build your stack
            </Link>
            <Link href="/shop" className="inline-flex h-14 items-center border border-espresso/30 px-9 text-xs uppercase tracking-[0.2em] transition hover:border-espresso">
              Shop the collection
            </Link>
          </div>
        </div>
        <div className="relative aspect-square bg-linen">
          <StackArt items={heroStack} className="h-full w-full" />
          <p className="absolute bottom-5 left-5 font-serif text-lg italic text-taupe">The signature five — $350</p>
        </div>
      </section>

      <section className="border-y border-sand/60 bg-linen/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 text-center sm:grid-cols-3 sm:px-8">
          {[
            ["Gold-filled, never plated", "Fifty times more gold than plating. Shower-safe and made to last decades."],
            ["Strung by hand", "Every stretch core is double-knotted and tested before it leaves the atelier."],
            ["Designed to stack", "Bead sizes from 3 to 6mm, so any combination tapers gracefully up the wrist."],
          ].map(([t, d]) => (
            <div key={t}>
              <div className="rule mx-auto" />
              <h2 className="mt-5 text-2xl">{t}</h2>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-taupe">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Featured</p>
            <h2 className="mt-3 text-4xl sm:text-5xl">The pieces people stack first</h2>
          </div>
          <Link href="/shop" className="text-[11px] uppercase tracking-[0.22em] underline-offset-8 hover:underline">
            View all {BRACELETS.length} →
          </Link>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
          {featured.map((b) => (
            <ProductCard key={b.slug} b={b} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid items-center gap-10 bg-espresso px-8 py-16 text-ivory md:grid-cols-[1.3fr_1fr] md:px-16">
          <div>
            <p className="eyebrow !text-sand">Your personal stylist</p>
            <h2 className="mt-4 text-4xl sm:text-5xl">Tell us the occasion. We&apos;ll tell you how to wear it.</h2>
          </div>
          <div>
            <p className="text-sm leading-relaxed text-sand">
              Build a stack, name the moment — a summer wedding, the office, a beach weekend — and receive a styling note
              written for exactly those bracelets.
            </p>
            <Link href="/stack" className="mt-8 inline-flex h-12 items-center border border-sand/50 px-8 text-xs uppercase tracking-[0.2em] transition hover:bg-ivory hover:text-espresso">
              Start styling
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
