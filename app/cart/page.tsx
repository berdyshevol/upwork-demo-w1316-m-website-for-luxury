import type { Metadata } from "next";
import { CartPageView } from "@/components/cart";

export const metadata: Metadata = { title: "Your bag" };

export default function CartPage() {
  return <CartPageView />;
}
