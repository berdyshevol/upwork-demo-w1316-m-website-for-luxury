"use client";
import Link from "next/link";
import { sizeOfWrist, wristSpoken, wristText } from "@/lib/wrist";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

/** The remembered wrist, said the same way in the menus and the footer. With none saved it says
 *  nothing, or offers the way to find it. */
export function WristLine({ className, invite = false, onNavigate }: { className?: string; /** Show a link to the size guide when no wrist is saved. */ invite?: boolean; onNavigate?: () => void }) {
  const { wrist } = useShop();
  const link = "inline-flex min-h-11 items-center underline decoration-1 underline-offset-4";
  if (wrist === null) return invite ? <p data-testid="wrist-line" className={className}><Link href="/size-guide" onClick={onNavigate} className={link}>Find your wrist size</Link></p> : null;
  return (
    <p data-testid="wrist-line" className={cn("flex flex-wrap items-baseline gap-x-5", className)}>
      <span>Your wrist: {wristText(wrist)} in, {sizeOfWrist(wrist).label}</span>
      <Link href="/size-guide" onClick={onNavigate} aria-label={`Change your wrist size, now ${wristSpoken(wrist)} in`} className={cn(link, "font-sans text-base")}>Change</Link>
    </p>
  );
}
