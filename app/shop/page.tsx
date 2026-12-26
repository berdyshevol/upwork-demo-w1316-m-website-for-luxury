import type { Metadata } from "next";
import { PRODUCTS } from "@/lib/catalog";
import { ShopPage } from "@/components/shop-page";

export const metadata: Metadata = { title: "All jewelry", description: "Bracelets, necklaces, earrings and rings strung from the same beads. Pick a metal, a pearl or a stone and see every piece that has it." };

export default function Shop() {
  return <ShopPage title="All jewelry" href="/shop" products={PRODUCTS} />;
}
