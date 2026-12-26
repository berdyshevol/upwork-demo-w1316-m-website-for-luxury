import { describeSelection, formatPrice } from "@/lib/catalog";
import { cartItems, type CartLine } from "@/lib/shop-state";
import { cn } from "@/lib/utils";
import { LaidPiece } from "./laid-piece";

/** The pieces of an order, to read and not to change: small beside the checkout, laid out on the order page. */
export function OrderLines({ lines, large }: { lines: CartLine[]; large?: boolean }) {
  return (
    <ul className={cn(large ? "border-line lg:border-b" : "mt-3")}>
      {cartItems(lines).map(({ ref, product: p, sel, qty, price }) => (
        <li key={ref} data-testid="order-line" className={cn("grid border-line", large ? "grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-t py-4 lg:grid-cols-[12rem_minmax(0,1fr)_auto] lg:items-center lg:gap-x-6 lg:py-3 xl:gap-x-10 xl:grid-cols-[19rem_minmax(0,1fr)_auto]" : "grid-cols-[8rem_minmax(0,1fr)_auto] items-center gap-x-3 border-t py-2.5 first:border-t-0")}>
          <div className={cn(large && "max-lg:order-last max-lg:col-span-2")}><LaidPiece product={p} sel={sel} qty={qty} place={large ? "page" : "list"} eager /></div>
          <div>
            <p className={cn("font-serif leading-tight", large ? "text-[1.75rem]" : "text-xl")}>{p.name}</p>
            <p className={cn("text-soft", !large && "text-sm")}>{describeSelection(p, sel)}</p>
            {qty > 1 && <p className={cn("text-soft", !large && "text-sm")}>Quantity {qty}</p>}
          </div>
          <p className={cn(large && "pt-1.5 text-read lg:pt-0")}>{formatPrice(price * qty)}</p>
        </li>
      ))}
    </ul>
  );
}
