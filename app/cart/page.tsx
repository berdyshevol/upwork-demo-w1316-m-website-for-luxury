import type { Metadata } from "next";
import { Page } from "@/components/page";
import { CartPageView } from "@/components/cart";

export const metadata: Metadata = { title: "Your bag" };

export default function CartPage() {
  return <Page title="Your bag"><div className="mt-6"><CartPageView /></div></Page>;
}
