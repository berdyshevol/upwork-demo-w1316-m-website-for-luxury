import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { readStack } from "@/lib/store";
import { MobileNav } from "@/components/mobile-nav";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500"], style: ["normal", "italic"], variable: "--font-serif" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Elevé — Stackable Beaded Bracelets",
  description: "Hand-strung gold-filled, pearl and gemstone bracelets designed to be stacked. Build your stack and get a personal styling note.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#F7F3EC" };

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const count = (await readStack()).length;
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="min-h-screen">
        <div className="bg-espresso py-2 text-center text-[10px] uppercase tracking-luxe text-sand">
          Hand-strung in small batches<span className="hidden sm:inline"> · Gold-filled, never plated</span>
        </div>
        <header className="sticky top-0 z-40 border-b border-sand/60 bg-ivory/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:h-20 sm:px-8">
            <nav className="hidden flex-1 gap-8 text-[11px] uppercase tracking-[0.22em] md:flex">
              <Link href="/shop" className="hover:text-gold transition-colors">Shop</Link>
              <Link href="/stack" className="hover:text-gold transition-colors">Build your stack</Link>
            </nav>
            <Link href="/" className="font-serif text-3xl font-light tracking-[0.12em] sm:text-4xl" aria-label="Elevé home">
              Elevé
            </Link>
            <div className="flex flex-1 items-center justify-end gap-6 text-[11px] uppercase tracking-[0.22em]">
              <Link href="/settings" className="hidden hover:text-gold transition-colors md:inline">AI settings</Link>
              <Link href="/stack" className="flex items-center gap-2 hover:text-gold transition-colors" aria-label="Your stack">
                <span className="hidden sm:inline">Stack</span>
                <span data-testid="stack-count" className="flex h-6 min-w-6 items-center justify-center rounded-full border border-espresso/40 px-1.5 text-[10px] tracking-normal">
                  {count}
                </span>
              </Link>
              <MobileNav />
            </div>
          </div>
        </header>
        <main>{children}</main>
        <footer className="mt-24 border-t border-sand/60 bg-linen">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-3 sm:px-8">
            <div>
              <p className="font-serif text-3xl font-light tracking-[0.12em]">Elevé</p>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-taupe">Stackable beaded bracelets, strung by hand and made to be worn together.</p>
            </div>
            <div className="text-sm leading-7 text-taupe">
              <p className="eyebrow mb-3">The atelier</p>
              <p>14k gold-filled · freshwater pearl · natural stone</p>
              <p>Stretch cores double-knotted by hand</p>
            </div>
            <div className="text-sm leading-7 text-taupe">
              <p className="eyebrow mb-3">About this preview</p>
              <p>A design preview — no checkout. Your stack is saved in a cookie in this browser only.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
