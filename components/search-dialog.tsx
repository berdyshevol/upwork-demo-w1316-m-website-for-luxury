"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPrice, materialOf, priceRange, PRODUCTS, productHref } from "@/lib/catalog";
import { searchProducts } from "@/lib/filters";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ProductArt } from "./bead-art";

const IDEAS = ["Pearl", "Lapis", "Silver", "Initial", "Necklace"];

export function SearchDialog({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const hits = q.trim() ? searchProducts(q, PRODUCTS) : [];
  const all = `/shop?q=${encodeURIComponent(q.trim())}`;
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setQ(""); }}>
      <DialogTrigger className={className} aria-label="Search">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></svg>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="top-4 max-w-2xl translate-y-0 sm:top-20">
        <DialogTitle className="font-serif text-2xl">Search</DialogTitle>
        <form role="search" className="mt-4" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { setOpen(false); router.push(all); } }}>
          <input
            autoFocus type="search" enterKeyHint="search" aria-label="Search jewelry" maxLength={60} value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Pearl, lapis, a letter…" className="h-12 w-full border-b border-espresso/50 bg-transparent text-lg placeholder:text-taupe"
          />
        </form>
        <div className="mt-4" aria-live="polite">
          {!q.trim() ? (
            <div className="flex flex-wrap gap-2">
              {IDEAS.map((i) => <button key={i} onClick={() => setQ(i)} className="min-h-11 border border-sand px-4 text-sm hover:border-espresso">{i}</button>)}
            </div>
          ) : hits.length ? (
            <>
              <ul className="divide-y divide-sand/70">
                {hits.slice(0, 5).map((p) => (
                  <li key={p.slug}>
                    <Link data-testid="search-hit" href={productHref(p)} onClick={() => setOpen(false)} className="flex items-center gap-4 py-3 hover:bg-linen/60">
                      <ProductArt product={p} decorative className="h-16 w-16 shrink-0 bg-linen p-1" />
                      <span className="min-w-0 flex-1"><span className="block font-serif text-xl">{p.name}</span><span className="block text-sm text-taupe">{materialOf(p)}</span></span>
                      <span className="text-sm">{p.soldOut === true ? "Sold out" : `from ${formatPrice(priceRange(p).min)}`}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={all} onClick={() => setOpen(false)} className="mt-3 inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                {hits.length === 1 ? "See 1 result" : `See all ${hits.length} results`}
              </Link>
            </>
          ) : (
            <p className="py-6 text-taupe">Nothing matches “{q.trim()}”. Try a material or a colour.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
