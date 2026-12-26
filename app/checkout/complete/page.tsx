import type { Metadata } from "next";
import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { cartTotals } from "@/lib/shop-state";
import { POLICY } from "@/lib/site";
import { readOrder } from "@/lib/store";
import { buttonClass } from "@/components/ui/button";
import { Sum } from "@/components/sum";
import { WrittenCard } from "@/components/gift-card";
import { OrderLines } from "@/components/order-lines";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Demo order", robots: { index: false } };

export default async function CompletePage() {
  const order = await readOrder();
  if (!order)
    return <Page title="No demo order yet" intro="Orders in this demo are remembered only in the browser that made them." narrow><Link href="/shop" className={buttonClass("primary", "lg", "mt-8")}>Shop all jewelry</Link></Page>;
  const { subtotal, delivery, total } = cartTotals(order.lines, order.shipping), method = POLICY.shipping.find((m) => m.id === order.shipping)!;
  return (
    <Page title="Your demo order is placed" intro={<>Order <span data-testid="order-id">{order.id}</span>. Nothing was charged and nothing will be shipped. In the live shop, the customer and the owner would each receive an email now.</>}>
      <div className="mt-8 grid grid-cols-1 gap-x-16 gap-y-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:gap-x-28">
        <OrderLines lines={order.lines} large />
        <div className="space-y-8">
          {order.gift.wrap && <WrittenCard gift={order.gift} testId="order-gift" />}
          <div className="border-t border-ink pt-5">
            <dl className="space-y-1.5">
              <Sum label="Subtotal">{formatPrice(subtotal)}</Sum>
              <Sum label={`${method.label} shipping`} testId="order-shipping">{delivery ? formatPrice(delivery) : "Free"}</Sum>
              <Sum label="Total" testId="order-total" last>{formatPrice(total)}</Sum>
            </dl>
            <Link href="/shop" className={buttonClass("primary", "lg", "mt-7 w-full")}>Back to the shop</Link>
          </div>
        </div>
      </div>
    </Page>
  );
}
