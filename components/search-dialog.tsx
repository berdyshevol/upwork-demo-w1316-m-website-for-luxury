"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPrice, materialOf, PRODUCTS, productHref } from "@/lib/catalog";
import { offerIn, searchProducts } from "@/lib/filters";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ProductPicture } from "./picture";
import { useShop } from "./shop-provider";

const IDEAS = ["Pearl", "Lapis", "Silver", "Initial", "Necklace"];

/** Every result says what its card would say: the same price, for the same wrist. */
export function SearchDialog({ className }: { className?: string }) {
  const { wrist } = useShop();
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
            placeholder="Pearl, lapis, a letter…" className="h-12 w-full border-b border-edge bg-transparent text-lg placeholder:text-soft"
          />
        </form>
        <div className="mt-4" aria-live="polite">
          {!q.trim() ? (
            <div className="flex flex-wrap gap-2">
              {IDEAS.map((i) => <button key={i} onClick={() => setQ(i)} className="min-h-11 border border-line px-4 text-sm hover:border-ink">{i}</button>)}
            </div>
          ) : hits.length ? (
            <>
              <ul className="divide-y divide-line">
                {hits.slice(0, 5).map((p) => ({ p, o: offerIn(p, { metals: [], wrist }) })).map(({ p, o }) => (
                  <li key={p.slug}>
                    <Link data-testid="search-hit" href={productHref(p)} onClick={() => setOpen(false)} className="flex items-center gap-4 py-3 hover:bg-page">
                      <ProductPicture product={p} decorative sizes="72px" className="w-[4.5rem] shrink-0" />
                      <span className="min-w-0 flex-1"><span className="block font-serif text-name">{p.name}</span><span className="block text-sm text-soft">{materialOf(p)}</span>{o.odd && <span className="block text-sm">{o.size}</span>}</span>
                      <span data-testid="search-price" className="text-sm">{o.soldOut ? "Sold out" : `${o.from ? "from " : ""}${formatPrice(o.price)}`}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={all} onClick={() => setOpen(false)} className="mt-3 inline-flex min-h-11 items-center text-sm link">
                {hits.length === 1 ? "See 1 result" : `See all ${hits.length} results`}
              </Link>
            </>
          ) : (
            <p className="py-6 text-soft">Nothing matches “{q.trim()}”. Try a material or a colour.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
