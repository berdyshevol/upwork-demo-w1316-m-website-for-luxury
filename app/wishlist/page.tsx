import type { Metadata } from "next";
import { Page } from "@/components/page";
import { WishlistView } from "@/components/wishlist-view";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return <Page title="Wishlist" intro="Saved in this browser. No account needed."><WishlistView /></Page>;
}
