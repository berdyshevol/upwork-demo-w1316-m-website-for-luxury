"use client";
import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { ProductCard } from "./product-card";
import { useShop } from "./shop-provider";

export function WishlistView() {
  const { wishlist } = useShop();
  if (!wishlist.length)
    return <p className="py-10 text-taupe">Nothing saved yet. Tap the heart on any piece in <Link href="/shop" className="text-espresso underline underline-offset-4">the shop</Link>.</p>;
  return <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">{wishlist.map((s) => <ProductCard key={s} p={getProduct(s)!} />)}</div>;
}
