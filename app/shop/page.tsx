import type { Metadata } from "next";
import { PRODUCTS } from "@/lib/catalog";
import { Page } from "@/components/page";
import { ShopView } from "@/components/shop-view";

export const metadata: Metadata = { title: "All jewelry" };

export default function Shop() {
  return <Page title="All jewelry"><ShopView products={PRODUCTS} /></Page>;
}
