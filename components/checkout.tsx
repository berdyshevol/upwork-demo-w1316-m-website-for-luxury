"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPrice } from "@/lib/catalog";
import { cartTotals, type CartLine } from "@/lib/shop-state";
import { POLICY, shippingCost, type ShippingId } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { Empty, LooseEnd } from "./cart";
import { WrittenCard } from "./gift-card";
import { OrderLines } from "./order-lines";
import { Page } from "./page";
import { useShop } from "./shop-provider";
import { Sum } from "./sum";
import { cn } from "@/lib/utils";

export function Checkout() {
  const { cart, gift: saved, placeDemoOrder } = useShop();
  const router = useRouter();
  const [shipping, setShipping] = useState<ShippingId>("standard");
  const [placing, setPlacing] = useState<{ lines: CartLine[]; gift: typeof saved } | null>(null);
  const { lines, gift } = placing ?? { lines: cart, gift: saved }; // the order stays on screen while the next page loads
  if (!lines.length)
    return (
      <>
        <Page title="Demo checkout">
          <div className="mt-6"><Empty page /></div>
        </Page>
        <LooseEnd />
      </>
    );
  const { subtotal, delivery, total } = cartTotals(lines, shipping);

  const place = () => {
    setPlacing({ lines: cart, gift: saved });
    const id = `DEMO-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    placeDemoOrder({ id, lines: cart, shipping, gift: saved });
    router.push("/checkout/complete");
  };

  const section = "border-t border-line py-7";
  const toBag = "link inline-flex min-h-11 items-center";
  return (
    <Page title="Demo checkout" intro="This is a preview of the last step. It asks for no address and no card, and nothing will be charged or sent.">
      <div className="mt-8 grid grid-cols-1 gap-x-16 gap-y-6 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:gap-x-28">
        <div className="lg:border-b lg:border-line">
          <section className={section}>
            <h2>Delivery</h2>
            <p className="mt-2 text-soft">Sample customer, 12 Example Street, Springfield</p>
            <fieldset className="mt-3">
              <legend className="sr-only">Shipping speed</legend>
              {POLICY.shipping.map((m) => {
                const on = shipping === m.id, cost = shippingCost(m.id, subtotal);
                return (
                  <label key={m.id} className={cn("flex min-h-12 cursor-pointer items-center gap-3", on ? "font-medium" : "text-soft hover:text-ink")}>
                    <input type="radio" name="shipping" checked={on} onChange={() => setShipping(m.id)} className="h-5 w-5 shrink-0" />
                    <span className="flex-1"><span className={cn("decoration-1 underline-offset-[6px]", on && "underline decoration-ink")}>{m.label}, {m.total}</span></span>
                    <span>{cost ? formatPrice(cost) : "Free"}</span>
                  </label>
                );
              })}
            </fieldset>
          </section>
          <section className={section}>
            <h2>Gift</h2>
            <div className="mt-2">
              {gift.wrap ? <WrittenCard gift={gift} /> : <p className="text-soft">Not marked as a gift.</p>}
              <Link href="/cart#gift" aria-label={gift.wrap ? "Edit the gift card" : "Change, mark as a gift"} className={toBag}>{gift.wrap ? "Edit" : "Change"}</Link>
            </div>
          </section>
          <section className={section}>
            <h2>Payment</h2>
            <p className="mt-2 max-w-prose text-soft">No card details here, by design. In the live shop this step opens the secure form of the payment provider the owner chooses, which takes a fee per sale.</p>
          </section>
        </div>
        <aside aria-label="Your order" className="border-t border-ink pt-5 lg:sticky lg:top-24">
          <h2>Your order</h2>
          <OrderLines lines={lines} />
          <dl className="mt-5 space-y-1.5">
            <Sum label="Subtotal">{formatPrice(subtotal)}</Sum>
            <Sum label="Shipping" testId="order-shipping">{delivery ? formatPrice(delivery) : "Free"}</Sum>
            <Sum label="Total" testId="order-total" last>{formatPrice(total)}</Sum>
          </dl>
          {/* One button: at the end of the order on a wide screen, held at the bottom of a phone. */}
          <div data-buy-bar data-checkout-bar data-testid="place-bar" className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-t max-lg:border-line max-lg:bg-raised max-lg:pb-[env(safe-area-inset-bottom)] lg:mt-6">
            <div className="max-lg:flex max-lg:h-16 max-lg:items-center max-lg:justify-between max-lg:gap-3 max-lg:px-gutter">
              <p className="max-lg:leading-tight">
                <span className="block font-medium lg:hidden">{formatPrice(total)}</span>
                <span className="text-sm text-soft">Nothing is charged<span className="max-lg:sr-only"> or shipped</span><span className="max-lg:hidden">.</span></span>
              </p>
              <Button className="lg:mt-2 lg:min-h-14 lg:w-full" disabled={!!placing} onClick={place}>Place demo order</Button>
            </div>
          </div>
        </aside>
      </div>
    </Page>
  );
}
