"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { completeSelection, formatPrice, materialOf, productHref, type Product, type Selection } from "@/lib/catalog";
import { offerOf } from "@/lib/offer";
import { buttonClass } from "@/components/ui/button";
import { ProductPicture } from "./picture";
import { MetalDots } from "./option-picker";
import { QuickAdd } from "./quick-add";
import { WishButton } from "./wish-button";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

/** One card per design. The metal swatches change the picture, the price and the link; a saved wrist
 *  turns "from" into the price of the visitor's own size, unless the piece is a gift for somebody else.
 *  The collection pages have a card of their own, in shop-card.tsx. */
export function ProductCard({ p, related = false, giftWrist, finish, onAdded }: { p: Product; related?: boolean; /** A gift, for this wrist and not the visitor's own; null when the size is not known, so it is asked for. */ giftWrist?: number | null; finish?: string; /** Adds without opening the bag, and says what was added. */ onAdded?: (ref: string) => void }) {
  const shop = useShop(), gift = giftWrist !== undefined, wrist = gift ? giftWrist : shop.wrist;
  const t = (id: string) => (related ? `related-${id}` : `product-${id}`);
  const [sel, setSel] = useState<Selection>(() => completeSelection(p, { finish }));
  useEffect(() => setSel(completeSelection(p, { finish })), [p, finish]);
  const o = offerOf(p, sel, wrist, !gift);
  return (
    <article data-testid={related ? "related-card" : "product-card"} className="relative flex h-full flex-col">
      <Link href={productHref(p, sel.finish ? { finish: sel.finish } : {})} className="block">
        <div data-testid={t("image")}><ProductPicture product={p} sel={sel} decorative className={cn(o.soldOut && "opacity-60")} /></div>
        <div className="sm:flex sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-4">
          <h3 data-testid={t("name")} className="font-serif text-name font-normal">{p.name}</h3>
          <p>{o.soldOut ? <span className="text-soft">Sold out</span> : <>{o.from && <span className="text-soft">from </span>}<span data-testid={t("price")}>{formatPrice(o.price)}</span></>}</p>
        </div>
        <p data-testid={t("material")} className="mt-0.5 text-sm text-soft max-sm:min-h-[2.625rem]">{materialOf(p, sel)}</p>
        {o.size && <p data-testid="card-size" className="mt-0.5 text-sm">{o.size}</p>}
      </Link>
      <WishButton slug={p.slug} name={p.name} className="absolute -right-2 top-0" />
      <div className="mt-auto flex min-h-11 flex-wrap items-center justify-between gap-2 pt-2">
        <MetalDots product={p} value={sel.finish} onChange={(finish) => setSel({ ...sel, finish })} />
        {o.canAdd && <QuickAdd p={p} sel={{ finish: sel.finish }} wrist={wrist} gift={gift} onAdded={onAdded} className={buttonClass("outline", "md", "px-4")} />}
      </div>
    </article>
  );
}
