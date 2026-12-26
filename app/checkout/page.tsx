import type { Metadata } from "next";
import { Checkout } from "@/components/checkout";

export const metadata: Metadata = { title: "Demo checkout", robots: { index: false } };

export default function CheckoutPage() {
  return <Checkout />;
}
