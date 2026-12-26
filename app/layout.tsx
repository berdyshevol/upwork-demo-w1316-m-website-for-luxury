import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { readShop } from "@/lib/store";
import { CATEGORIES, CATEGORY_IDS, formatPrice } from "@/lib/catalog";
import { BRAND, POLICY } from "@/lib/site";
import { ShopProvider } from "@/components/shop-provider";
import { Header } from "@/components/header";
import { CartDrawer } from "@/components/cart";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500"], style: ["normal", "italic"], variable: "--font-serif" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: `${BRAND}, beaded bracelets made to stack`, template: `%s | ${BRAND}` },
  description: "Gold-filled, silver, pearl and natural stone bracelets designed to be worn together. Build your own stack and see it on the wrist.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#F7F3EC", viewportFit: "cover" };

// Every page starts from the visitor's own cookies, so nothing may be prerendered with an empty cart.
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
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-ivory focus:px-4 focus:py-3">Skip to content</a>
        <ShopProvider initial={await readShop()}>
          <p className="bg-espresso px-4 py-2 text-center text-xs text-ivory">
            Free standard shipping from {formatPrice(POLICY.freeShippingFrom)}<span className="hidden sm:inline">, returns within {POLICY.returnDays} days</span>
          </p>
          <Header />
          <main id="main">{children}</main>
          <CartDrawer />
        </ShopProvider>
        <footer className="mt-20 border-t border-sand/60 bg-linen">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-5 py-14 sm:px-8 md:grid-cols-4">
            {FOOTER.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <p className="font-serif text-2xl">{c.title}</p>
                <ul className="mt-2">
                  {c.links.map(([href, label]) => <li key={href}><Link href={href} className="flex min-h-10 items-center text-sm text-taupe hover:text-espresso">{label}</Link></li>)}
                </ul>
              </nav>
            ))}
            <div className="text-sm leading-relaxed text-taupe">
              <p className="font-serif text-2xl text-espresso">About this demo</p>
              <p className="mt-3">{BRAND} is a placeholder brand with sample products, prices and policies. Nothing is sold and no payment is taken. Your cart, stack and wishlist are kept in cookies in this browser only.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
