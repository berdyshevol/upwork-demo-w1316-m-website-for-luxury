import Link from "next/link";
import { CATEGORIES, CATEGORY_IDS } from "@/lib/catalog";
import { BRAND, SHIPPING_LINE } from "@/lib/site";
import { WristLine } from "./wrist-line";

const LINKS = [
  { title: "Shop", links: [["/shop", "All jewelry"], ...CATEGORY_IDS.map((id) => [`/shop/${id}`, CATEGORIES[id].label]), ["/stacks", "Ready-made stacks"], ["/stack", "Build a stack"], ["/gifts", "Gifts"]] },
  { title: "Help", links: [["/size-guide", "Size guide"], ["/care", "Materials and care"], ["/shipping", "Shipping and returns"], ["/faq", "Questions"], ["/contact", "Contact"], ["/about", "About"], ["/wishlist", "Wishlist"], ["/settings", "AI settings"]] },
];

export function Footer() {
  return (
    <footer className="on-lacquer mt-section bg-lacquer text-raised">
      <div className="mx-auto max-w-shop px-gutter pb-6 pt-5 lg:pb-16 lg:pt-14">
        <WristLine invite className="font-serif text-[1.75rem] leading-tight" />
        <div className="mt-1 grid grid-cols-2 gap-x-6 lg:mt-10 lg:grid-cols-12 lg:gap-x-12">
          {LINKS.map((c) => (
            <nav key={c.title} aria-label={c.title} className="lg:col-span-4">
              <p className="hidden font-medium lg:block">{c.title}</p>
              <ul className="gap-x-6 lg:mt-2 lg:columns-2">
                {c.links.map(([href, label]) => <li key={href}><Link href={href} className="inline-flex min-h-11 items-center text-[#C3D0CA] hover:text-raised">{label}</Link></li>)}
              </ul>
            </nav>
          ))}
          <div className="col-span-2 mt-3 text-sm text-[#C3D0CA] lg:col-span-4 lg:mt-0 lg:text-base">
            <p className="text-pretty text-raised">{SHIPPING_LINE}</p>
            <p className="mt-2 max-w-[56ch] text-pretty lg:mt-4">{BRAND} is a placeholder brand with sample products, prices and policies. Nothing is sold and no payment is taken. The pictures are drawn by the site&apos;s own code. Your bag, stack, wishlist and wrist size are kept in cookies in this browser only.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
