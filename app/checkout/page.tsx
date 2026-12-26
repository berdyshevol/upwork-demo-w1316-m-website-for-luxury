import type { Metadata } from "next";
import { Page } from "@/components/page";
import { Checkout } from "@/components/checkout";

export const metadata: Metadata = { title: "Demo checkout", robots: { index: false } };

export default function CheckoutPage() {
  return <Page title="Demo checkout" intro="This is a preview of the last step. It asks for no address and no card, and nothing will be charged or sent."><Checkout /></Page>;
}
