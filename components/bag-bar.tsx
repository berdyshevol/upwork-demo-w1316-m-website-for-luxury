"use client";
import { describeSelection, formatPrice, parseRef } from "@/lib/catalog";
import { pieces } from "@/lib/collection";
import { cartTotals } from "@/lib/shop-state";
import { Button } from "./ui/button";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

/** After the first piece is added on a collection page: what went in, a way to take it out again, and
 *  the bag. It stays until the visitor leaves the page, and nothing is ever hidden behind it. */
export function BagBar({ last, onUndo, gift = false }: { last: { ref: string; undone: boolean }; onUndo: () => void; /** Adds a line about the wrapping; a phone then gets a second row. */ gift?: boolean }) {
  const { cart, setCartOpen } = useShop();
  const { count, subtotal } = cartTotals(cart), { product, sel } = parseRef(last.ref)!;
  const size = sel.size || sel.length || sel.ring ? `, ${describeSelection(product, { ...sel }).split(", ").at(-1)}` : "";
  const inBag = !last.undone && cart.some((l) => l.ref === last.ref);
  if (!count) return null;
  return (
    <div data-bag-bar={gift ? "gift" : ""} data-testid="bag-bar" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-raised pb-[env(safe-area-inset-bottom)]">
      <div className={cn("mx-auto flex max-w-shop items-center gap-3 px-gutter sm:gap-6", gift ? "h-[6.75rem] flex-wrap content-center gap-y-1 sm:h-16 sm:flex-nowrap" : "h-16")}>
        <p className={cn("min-w-0 truncate", gift && "max-sm:w-full max-sm:leading-snug")}>
          {product.name}<span className="text-soft">{inBag ? size : " taken out"}</span>
          {gift && inBag && <><span className="max-sm:sr-only">. </span><span className="max-sm:block max-sm:text-sm max-sm:text-soft">This order will be gift wrapped</span></>}
        </p>
        {inBag && <button onClick={onUndo} aria-label={`Undo, take ${product.name} out of the bag`} className={cn("link min-h-11 shrink-0 px-1", gift && "max-sm:order-last")}>Undo</button>}
        <Button className={cn("ml-auto shrink-0", gift && "max-sm:flex-1")} onClick={() => setCartOpen(true)}><span>View bag, <span className="max-sm:sr-only">{pieces(count)}, </span>{formatPrice(subtotal)}</span></Button>
      </div>
    </div>
  );
}
