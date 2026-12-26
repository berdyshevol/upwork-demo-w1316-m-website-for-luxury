"use client";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

export function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.3">
      <path d="M12 20s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.3 12 20 12 20Z" />
    </svg>
  );
}

export function WishButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const { wishlist, toggleWish } = useShop();
  const on = wishlist.includes(slug);
  return (
    <button aria-pressed={on} aria-label={`Save ${name} to wishlist`} onClick={() => toggleWish(slug)} className={cn("flex h-11 w-11 items-center justify-center", className)}>
      <HeartIcon filled={on} />
    </button>
  );
}
