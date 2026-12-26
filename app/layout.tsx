import type { Metadata, Viewport } from "next";
import { Baskervville, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import { readShop } from "@/lib/store";
import { BRAND } from "@/lib/site";
import { ShopProvider } from "@/components/shop-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-raised focus:px-4 focus:py-3">Skip to content</a>
        <ShopProvider initial={await readShop()}>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <CartDrawer />
        </ShopProvider>
      </body>
    </html>
  );
}
