import type { Metadata } from "next";
import { formatPrice } from "@/lib/catalog";
import { POLICY } from "@/lib/site";
import { Page, Prose } from "@/components/page";

export const metadata: Metadata = { title: "Shipping and returns" };

export default function ShippingPage() {
  return (
    <Page title="Shipping and returns" intro="Sample terms for this demo. The owner sets the real ones in one place, and every page follows." narrow>
      <Prose>
        <h2>Shipping</h2>
        <ul>
          <li>Orders leave the studio in {POLICY.dispatch}.</li>
          {POLICY.shipping.map((m) => <li key={m.id}>{m.label}: {formatPrice(m.price)}, {m.detail}{m.id === "standard" && `. Free from ${formatPrice(POLICY.freeShippingFrom)}`}.</li>)}
        </ul>
        <h2>Returns</h2>
        <p>Send any unworn piece back within {POLICY.returnDays} days of delivery for a refund or a different size.</p>
        <h2>Gifts</h2>
        <p>Choose gift wrapping in the cart and add a message of up to {POLICY.noteMax} characters. Prices are left off the slip.</p>
      </Prose>
    </Page>
  );
}
