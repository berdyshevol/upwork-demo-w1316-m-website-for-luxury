"use client";
import type { Item } from "@/lib/catalog";
import { formatPrice } from "@/lib/catalog";
import { PIECE, pieceSrcSet } from "@/lib/renders";
import { cn } from "@/lib/utils";

/** `no`: why it cannot be worn in this size, in words. */
export interface Partner extends Item { no: string; on: boolean }

/** The bracelets this one is made to sit beside, as short strands at one scale. Each row is one button. */
export function PartnerStrands({ partners, onToggle, children }: { partners: Partner[]; onToggle: (slug: string) => void; children: React.ReactNode }) {
  return (
    <section aria-labelledby="wear-with" className="mx-auto max-w-shop px-gutter pt-6 lg:pt-[72px]">
      <h2 id="wear-with" className="text-section">Wear it with</h2>
      <ul className="mt-1 lg:mt-3 lg:grid lg:grid-cols-3 lg:gap-x-12">
        {partners.map((b) => (
          <li key={b.product.slug}>
            <button type="button" aria-pressed={b.on} disabled={!!b.no} onClick={() => onToggle(b.product.slug)} className="group grid min-h-[64px] w-full grid-cols-[6.75rem_minmax(0,1fr)_auto] items-center gap-x-3 text-left disabled:cursor-not-allowed lg:grid-cols-[minmax(0,1fr)_auto] lg:items-baseline">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pieceSrcSet(b.product, b.sel).split(" ")[0]} srcSet={pieceSrcSet(b.product, b.sel)} sizes="(min-width: 1024px) 30vw, 128px" width={PIECE.w} height={PIECE.h} alt="" loading="lazy" decoding="async" className={cn("piece-fade w-32 max-w-none -translate-x-2.5 lg:col-span-2 lg:w-[112%] lg:-translate-x-[6%]", b.no && "opacity-40")} />
              <span className="min-w-0 lg:flex lg:items-baseline lg:gap-3">
                <span className={cn("block font-serif text-xl leading-tight lg:text-name", b.no && "text-soft")}>{b.product.name}</span>
                <span className="block text-sm text-soft">{b.no || formatPrice(b.price)}</span>
              </span>
              {!b.no && <span className="min-w-[3.75rem] text-right underline decoration-edge underline-offset-[6px] transition-colors duration-fast group-hover:decoration-ink group-aria-pressed:decoration-ink">{b.on ? "Take off" : "Put on"}</span>}
            </button>
          </li>
        ))}
      </ul>
      {children}
    </section>
  );
}
