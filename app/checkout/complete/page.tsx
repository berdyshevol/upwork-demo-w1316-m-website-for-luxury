import type { Metadata } from "next";
import Link from "next/link";
import { readOrder } from "@/lib/store";
import { Page } from "@/components/page";
import { OrderSummary } from "@/components/checkout";

export const metadata: Metadata = { title: "Demo order", robots: { index: false } };

export default async function CompletePage() {
  const order = await readOrder();
  if (!order)
    return <Page title="No demo order yet" intro="Orders in this demo are remembered only in the browser that made them." narrow><Link href="/shop" className="mt-8 inline-flex h-14 items-center bg-espresso px-9 text-ivory">Shop all jewelry</Link></Page>;
  return (
    <Page title="That is the whole journey" intro={<>Demo order <span data-testid="order-id">{order.id}</span>. Nothing was charged and nothing will be shipped. In the live shop, the customer and the owner would each receive an email now.</>} narrow>
      <div className="mt-8 bg-linen p-6 sm:p-8">
        <OrderSummary lines={order.lines} shipping={order.shipping} />
        {order.gift.wrap && <p className="mt-5 border-t border-sand pt-4" data-testid="order-gift">Gift wrapped{order.gift.note && <>, with a card: <span className="font-serif text-xl italic">{order.gift.note}</span></>}</p>}
      </div>
      <Link href="/shop" className="mt-8 inline-flex h-14 items-center bg-espresso px-9 text-ivory">Back to the shop</Link>
    </Page>
  );
}
