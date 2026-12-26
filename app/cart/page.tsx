import type { Metadata } from "next";
import { Page } from "@/components/page";
import { CartPageView } from "@/components/cart";

export const metadata: Metadata = { title: "Your cart" };

export default function CartPage() {
  return <Page title="Your cart"><div className="mt-6"><CartPageView /></div></Page>;
}
