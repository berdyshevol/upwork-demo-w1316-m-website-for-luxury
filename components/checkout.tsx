"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { describeSelection, formatPrice } from "@/lib/catalog";
import { cartTotals, type CartLine } from "@/lib/shop-state";
import { POLICY, shippingCost, type ShippingId } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { ProductArt } from "./bead-art";
import { EmptyCart, GiftFields } from "./cart";
import { useShop } from "./shop-provider";

export function OrderSummary({ lines, shipping }: { lines: CartLine[]; shipping: ShippingId }) {
  const { items, subtotal, delivery, total } = cartTotals(lines, shipping);
  return (
    <div>
      <ul className="divide-y divide-sand">
        {items.map((i) => (
          <li key={i.ref} data-testid="order-line" className="flex items-center gap-4 py-3">
            <ProductArt product={i.product} sel={i.sel} decorative className="h-16 w-16 shrink-0 bg-ivory p-1" />
            <span className="min-w-0 flex-1"><span className="block font-serif text-lg leading-tight">{i.product.name}{i.qty > 1 && ` × ${i.qty}`}</span><span className="block text-sm text-taupe">{describeSelection(i.product, i.sel)}</span></span>
            <span className="text-sm">{formatPrice(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-2 border-t border-sand pt-4">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Shipping</dt><dd data-testid="order-shipping">{delivery ? formatPrice(delivery) : "Free"}</dd></div>
        <div className="flex justify-between font-serif text-2xl"><dt>Total</dt><dd data-testid="order-total">{formatPrice(total)}</dd></div>
      </dl>
    </div>
  );
}

export function Checkout() {
  const { cart, gift, placeDemoOrder } = useShop();
  const router = useRouter();
  const [shipping, setShipping] = useState<ShippingId>("standard");
  const [placing, setPlacing] = useState<CartLine[] | null>(null);
  const lines = placing ?? cart; // keep the summary on screen while the next page loads
  if (!lines.length) return <EmptyCart />;
  const { subtotal } = cartTotals(lines);

  const place = () => {
    setPlacing(cart);
    const id = `DEMO-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    placeDemoOrder({ id, lines: cart, shipping, gift });
    router.push("/checkout/complete");
  };

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
      <div className="divide-y divide-sand border-y border-sand">
        <section className="py-7">
          <h2 className="text-2xl">Delivery</h2>
          <p className="mt-2 text-taupe">Sample customer, 12 Example Street, Springfield</p>
          <fieldset className="mt-4">
            <legend className="sr-only">Shipping speed</legend>
            {POLICY.shipping.map((m) => (
              <label key={m.id} className="flex min-h-14 cursor-pointer items-center gap-3 border border-sand px-4 [&+label]:mt-2 has-[:checked]:border-espresso">
                <input type="radio" name="shipping" checked={shipping === m.id} onChange={() => setShipping(m.id)} className="h-5 w-5 accent-espresso" />
                <span className="flex-1">{m.label}<span className="block text-sm text-taupe">{m.detail}</span></span>
                <span className="text-sm">{shippingCost(m.id, subtotal) ? formatPrice(shippingCost(m.id, subtotal)) : "Free"}</span>
              </label>
            ))}
          </fieldset>
        </section>
        <section className="py-7"><h2 className="text-2xl">Gift</h2><div className="mt-2"><GiftFields idPrefix="checkout" /></div></section>
        <section className="py-7">
          <h2 className="text-2xl">Payment</h2>
          <p className="mt-2 max-w-prose leading-relaxed text-taupe">No card details here, by design. In the live shop this step opens the secure form of the payment provider the owner chooses, which takes a fee per sale.</p>
        </section>
      </div>
      <aside className="h-fit bg-linen p-6 sm:p-8">
        <h2 className="text-2xl">Your order</h2>
        <div className="mt-2"><OrderSummary lines={lines} shipping={shipping} /></div>
        <Button size="lg" className="mt-6 w-full" disabled={!!placing} onClick={place}>Place demo order</Button>
        <p className="mt-3 text-sm text-taupe">Nothing is charged or shipped.</p>
      </aside>
    </div>
  );
}
