import type { Metadata, Viewport } from "next";
import { Baskervville, Hanken_Grotesk } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { readShop } from "@/lib/store";
import { CATEGORIES, CATEGORY_IDS, formatPrice } from "@/lib/catalog";
import { BRAND, POLICY } from "@/lib/site";
import { ShopProvider } from "@/components/shop-provider";
import { Header } from "@/components/header";
import { CartDrawer } from "@/components/cart";

const serif = Baskervville({ subsets: ["latin"], weight: "400", variable: "--font-serif" });
const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: `${BRAND}, beaded bracelets strung to your wrist`, template: `%s | ${BRAND}` },
  description: "Gold-filled, silver, pearl and natural stone bracelets in four sizes. Set your wrist once and see every strand in the size that fits.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#E3E5E3", viewportFit: "cover" };

// Every page starts from the visitor's own cookies, so nothing may be prerendered with an empty bag.
export const dynamic = "force-dynamic";

const FOOTER = [
  { title: "Shop", links: [["/shop", "All jewelry"], ...CATEGORY_IDS.map((id) => [`/shop/${id}`, CATEGORIES[id].label]), ["/stacks", "Ready-made stacks"], ["/gifts", "Gifts"]] },
  { title: "Help", links: [["/size-guide", "Size guide"], ["/care", "Materials and care"], ["/shipping", "Shipping and returns"], ["/faq", "Questions"], ["/contact", "Contact"]] },
  { title: BRAND, links: [["/about", "About"], ["/stack", "Build your stack"], ["/wishlist", "Wishlist"], ["/settings", "AI settings"]] },
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-raised focus:px-4 focus:py-3">Skip to content</a>
        <ShopProvider initial={await readShop()}>
          <p className="bg-lacquer px-4 py-1.5 text-center text-sm text-raised">
            Free standard shipping from {formatPrice(POLICY.freeShippingFrom)}<span className="hidden sm:inline">, returns within {POLICY.returnDays} days</span>
          </p>
          <Header />
          <main id="main">{children}</main>
          <CartDrawer />
        </ShopProvider>
        <footer className="on-lacquer mt-24 bg-lacquer text-raised">
          <div className="mx-auto grid max-w-shop grid-cols-2 gap-x-6 gap-y-10 px-gutter py-14 lg:grid-cols-5">
            {FOOTER.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <p className="font-medium">{c.title}</p>
                <ul className="mt-2">
                  {c.links.map(([href, label]) => <li key={href}><Link href={href} className="inline-flex min-h-11 items-center text-[#C3D0CA] hover:text-raised lg:min-h-9">{label}</Link></li>)}
                </ul>
              </nav>
            ))}
            <div className="col-span-2 max-w-[46ch] text-[#C3D0CA]">
              <p className="font-medium text-raised">About this demo</p>
              <p className="mt-3">{BRAND} is a placeholder brand with sample products, prices and policies. Nothing is sold and no payment is taken. The pictures are drawn by the site&apos;s own code. Your bag, stack, wishlist and wrist size are kept in cookies in this browser only.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
