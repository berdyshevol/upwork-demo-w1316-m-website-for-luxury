import type { Metadata } from "next";
import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { GIFT_SETS } from "@/lib/bundles";
import { BUDGETS, RECIPIENTS } from "@/lib/gifts";
import { Page } from "@/components/page";
import { BundleCard } from "@/components/bundle-card";
import { ProductCard } from "@/components/product-card";

export const metadata: Metadata = { title: "Gifts" };

export default function GiftsPage() {
  const chip = "flex min-h-12 items-center justify-center border border-espresso/30 px-5 text-center hover:border-espresso";
  return (
    <Page title="Gifts" intro="Wrapping and a card with your own message are part of every gift order. Not sure of the size? A wrist you cannot measure is most safely a Classic.">
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <nav aria-label="By budget"><h2 className="text-2xl">By budget</h2><div className="mt-3 grid grid-cols-2 gap-3">{BUDGETS.map((b) => <Link key={b.href} href={b.href} className={chip}>{b.label}</Link>)}</div></nav>
        <nav aria-label="By person"><h2 className="text-2xl">By person</h2><div className="mt-3 grid grid-cols-2 gap-3">{RECIPIENTS.map((r) => <a key={r.id} href={`#${r.id}`} className={chip}>{r.title}</a>)}</div></nav>
      </div>
      <h2 className="mt-14 text-3xl sm:text-4xl">Gift sets</h2>
      <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-3">{GIFT_SETS.map((b) => <BundleCard key={b.slug} b={b} />)}</div>
      {RECIPIENTS.map((r) => (
        <section key={r.id} id={r.id} className="scroll-mt-28 pt-16">
          <h2 className="text-3xl sm:text-4xl">{r.title}</h2>
          <p className="mt-2 text-taupe">{r.line}</p>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">{r.picks.map((s) => <ProductCard key={s} p={getProduct(s)!} />)}</div>
        </section>
      ))}
    </Page>
  );
}
