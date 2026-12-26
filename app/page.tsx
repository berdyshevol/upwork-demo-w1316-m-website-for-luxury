import Link from "next/link";
import { CATEGORIES, formatPrice, getProduct } from "@/lib/catalog";
import { GIFT_SETS, totalOf } from "@/lib/bundles";
import { homeSeen } from "@/lib/store";
import { HomeStage } from "@/components/home-stage";
import { LooseStrands } from "@/components/loose-strands";
import { StackChooser } from "@/components/stack-chooser";
import { ProductPicture } from "@/components/picture";
import { WhenNear } from "@/components/when-near";

// Each picture is as wide as the space its camera sees, so the pieces keep their true relative size:
// 178 mm for the necklace, 82 for the earrings, 38 for the ring.
const FAMILY = [
  { id: "necklaces", slug: "aurelia-necklace", wide: "w-full", sizes: "(min-width: 1024px) 50vw, 60vw" },
  { id: "earrings", slug: "aurelia-hoops", wide: "w-[46.07%]", sizes: "(min-width: 1024px) 24vw, 30vw" },
  { id: "rings", slug: "filament-ring", wide: "w-[21.35%]", sizes: "(min-width: 1024px) 11vw, 15vw" },
] as const;

export default async function Home() {
  const gifts = formatPrice(Math.min(...GIFT_SETS.map((b) => totalOf(b.pieces))));
  return (
    <>
      <HomeStage seen={await homeSeen()} />
      <LooseStrands />
      <StackChooser />

      <section aria-labelledby="family" className="mx-auto max-w-shop px-gutter pt-section">
        <h2 id="family" className="text-section">The same strands, longer and smaller</h2>
        <ul className="mt-6 flex flex-wrap items-end gap-x-[8%] gap-y-8 lg:mt-2 lg:grid lg:grid-cols-[178fr_82fr_38fr] lg:gap-x-12">
          {FAMILY.map((f) => (
            <li key={f.id} className={`${f.wide} lg:w-auto`}>
              <Link href={`/shop/${f.id}`} className="group block">
                <span data-testid="family-picture" className="block"><WhenNear className="aspect-[6/5]"><ProductPicture product={getProduct(f.slug)!} decorative sizes={f.sizes} /></WhenNear></span>
                <span className="mt-2 flex min-h-11 items-center font-serif text-[1.75rem] leading-tight underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-fast group-hover:decoration-ink">{CATEGORIES[f.id].label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Gifts" className="mx-auto grid max-w-shop px-gutter pt-section lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="font-serif text-[clamp(1.75rem,1.2rem+1.7vw,2.25rem)] leading-[1.2] tracking-[-0.01em]">Giving it to someone? Gift sets start at {gifts}, with a card in your own words.</p>
          <Link href="/gifts" className="link mt-3 inline-flex min-h-11 items-center">See gift ideas</Link>
        </div>
      </section>
    </>
  );
}
