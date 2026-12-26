import Link from "next/link";
import { PRODUCTS, type Product } from "@/lib/catalog";
import { shopLinks } from "@/lib/collection";
import { ShopView } from "./shop-view";

/** The frame of every collection page: the title and, on the same line, the other categories. */
export function ShopPage({ title, href, products }: { title: string; href: string; products: Product[] }) {
  return (
    // Pictures hold their place, so nothing here needs scroll anchoring; it would push the unfolding panel out of sight.
    <section className="[overflow-anchor:none] mx-auto max-w-shop px-gutter pb-8 pt-5 lg:pt-7">
      <div className="lg:flex lg:items-baseline lg:justify-between lg:gap-x-12">
        <h1 className="lg:text-[4.5rem]">{title}</h1>
        <nav aria-label="Categories" className="mt-1 lg:mt-0">
          <ul className="flex flex-wrap gap-x-[clamp(0.625rem,3.4vw,1.25rem)] lg:gap-x-8">
            {shopLinks(PRODUCTS).map((l) => <li key={l.href}><Link href={l.href} aria-current={l.href === href ? "page" : undefined} className="nav-link text-soft aria-[current]:text-ink"><span>{l.label}</span></Link></li>)}
          </ul>
        </nav>
      </div>
      <ShopView key={href} products={products} />
    </section>
  );
}
