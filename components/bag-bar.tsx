"use client";
import { describeSelection, formatPrice, parseRef } from "@/lib/catalog";
import { pieces } from "@/lib/collection";
import { cartTotals } from "@/lib/shop-state";
import { Button } from "./ui/button";
import { useShop } from "./shop-provider";

/** After the first piece is added on a collection page: what went in, a way to take it out again, and
 *  the bag. It stays until the visitor leaves the page, and nothing is ever hidden behind it. */
export function BagBar({ last, onUndo }: { last: { ref: string; undone: boolean }; onUndo: () => void }) {
  const { cart, setCartOpen } = useShop();
  const { count, subtotal } = cartTotals(cart), { product, sel } = parseRef(last.ref)!;
  const inBag = !last.undone && cart.some((l) => l.ref === last.ref);
  if (!count) return null;
  return (
    <div data-bag-bar data-testid="bag-bar" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-raised pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex h-16 max-w-shop items-center gap-3 px-gutter sm:gap-6">
        <p className="min-w-0 truncate">{product.name}{inBag ? <span className="text-soft">{sel.size || sel.length || sel.ring ? `, ${describeSelection(product, { ...sel }).split(", ").at(-1)}` : ""}</span> : <span className="text-soft"> taken out</span>}</p>
        {inBag && <button onClick={onUndo} aria-label={`Undo, take ${product.name} out of the bag`} className="link min-h-11 shrink-0 px-1">Undo</button>}
        <Button className="ml-auto shrink-0" onClick={() => setCartOpen(true)}><span>View bag, <span className="max-sm:sr-only">{pieces(count)}, </span>{formatPrice(subtotal)}</span></Button>
      </div>
    </div>
  );
}
