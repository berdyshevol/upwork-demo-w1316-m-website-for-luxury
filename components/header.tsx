"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES, CATEGORY_IDS } from "@/lib/catalog";
import { STACKS } from "@/lib/bundles";
import { FAMILIES } from "@/lib/beads";
import { BRAND } from "@/lib/site";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { HeartIcon } from "./wish-button";
import { SearchDialog } from "./search-dialog";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/stacks", label: "Stacks" },
  { href: "/stack", label: "Build your stack" },
  { href: "/gifts", label: "Gifts" },
  { href: "/about", label: "About" },
];
const MATERIALS = (["gold", "silver", "pearl", "stone"] as const).map((id) => ({ href: `/shop?material=${id}`, label: FAMILIES[id] }));
const TYPES = [{ href: "/shop", label: "All jewelry" }, ...CATEGORY_IDS.map((id) => ({ href: `/shop/${id}`, label: CATEGORIES[id].label }))];

function Badge({ n, label, testId }: { n: number; label: string; testId?: string }) {
  return (
    <span data-testid={testId} aria-label={label} className="flex h-5 min-w-5 items-center justify-center rounded-full border border-edge px-1 text-xs leading-none">{n}</span>
  );
}

export function Header() {
  const { cart, stack, wishlist, setCartOpen } = useShop();
  const count = cart.reduce((n, l) => n + l.qty, 0);
  const icon = "flex h-11 min-w-11 items-center justify-center gap-1.5 hover:text-soft";
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page">
      <div className="mx-auto flex h-14 max-w-shop items-center justify-between gap-4 px-gutter max-sm:px-3 lg:h-[4.5rem]">
        <div className="flex flex-1 items-center">
          <MobileMenu />
          <nav aria-label="Main" className="hidden items-center gap-5 whitespace-nowrap lg:flex xl:gap-7">
            <ShopMenu />
            {NAV.map((l) => (
              <Link key={l.href} href={l.href} className={cn("flex min-h-11 items-center gap-2 hover:text-soft", l.href === "/about" && "max-xl:hidden")}>
                {l.label}
                {l.href === "/stack" && <Badge n={stack.length} label={`${stack.length} in your stack`} testId="stack-count" />}
              </Link>
            ))}
          </nav>
        </div>
        <Link href="/" className="font-serif text-[1.75rem] leading-none lg:text-[2rem]" aria-label={`${BRAND} home`}>{BRAND}</Link>
        <div className="flex flex-1 items-center justify-end">
          <SearchDialog className={icon} />
          <Link href="/wishlist" className={cn(icon, "hidden sm:flex")} aria-label={`Wishlist, ${wishlist.length} saved`}>
            <HeartIcon filled={wishlist.length > 0} />
          </Link>
          <button onClick={() => setCartOpen(true)} className={icon} aria-label={`Open bag, ${count} ${count === 1 ? "piece" : "pieces"}`}>
            <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M5 8.5h14l1 11.5H4L5 8.5Z" /><path d="M8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5" /></svg>
            <span data-testid="cart-count" className="min-w-4 text-sm">{count}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function ShopMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const column = (title: string, links: { href: string; label: string }[]) => (
    <div>
      <p className="font-medium">{title}</p>
      <ul className="mt-3">
        {links.map((l) => (
          <li key={l.href}><Link href={l.href} onClick={() => setOpen(false)} className="flex min-h-10 items-center text-soft hover:text-ink">{l.label}</Link></li>
        ))}
      </ul>
    </div>
  );
  return (
    <div ref={root} onBlur={(e) => { if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button aria-expanded={open} aria-controls="shop-menu" onClick={() => setOpen(!open)} className="flex min-h-11 items-center gap-1.5 hover:text-soft">
        Shop
        <svg viewBox="0 0 10 6" width="9" height="6" aria-hidden className={cn("transition-transform", open && "rotate-180")}><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" /></svg>
      </button>
      {open && (
        <div id="shop-menu" className="absolute inset-x-0 top-full border-b border-line bg-raised appear">
          <div className="mx-auto grid max-w-shop grid-cols-3 gap-10 px-gutter py-10">
            {column("By type", TYPES)}
            {column("By material", MATERIALS)}
            {column("Ready-made stacks", STACKS.map((s) => ({ href: `/stacks/${s.slug}`, label: s.name })))}
          </div>
        </div>
      )}
    </div>
  );
}

function MobileMenu() {
  const { stack, wishlist } = useShop();
  const link = (href: string, label: string, className: string) => (
    <SheetClose asChild key={href}><Link href={href} className={className}>{label}</Link></SheetClose>
  );
  const big = "flex min-h-12 items-center text-2xl";
  const small = "flex min-h-11 items-center text-soft";
  return (
    <Sheet>
      <SheetTrigger className="-ml-1 flex h-11 w-11 flex-col items-center justify-center lg:hidden" aria-label="Open menu">
        <span className="block h-px w-6 bg-lacquer" />
        <span className="mt-1.5 block h-px w-6 bg-lacquer" />
      </SheetTrigger>
      <SheetContent side="left" className="overflow-y-auto">
        <SheetTitle className="text-sm text-soft">Menu</SheetTitle>
        <nav aria-label="Main" className="mt-8">
          {link("/shop", "Shop all jewelry", big)}
          <div className="mb-3 grid grid-cols-2 pl-1">{TYPES.slice(1).map((l) => link(l.href, l.label, small))}</div>
          {link("/stacks", "Stacks", big)}
          {link("/stack", `Build your stack${stack.length ? ` (${stack.length})` : ""}`, big)}
          {link("/gifts", "Gifts", big)}
          {link("/about", "About", big)}
          <div className="mt-6 border-t border-line pt-4">
            {link("/wishlist", `Wishlist${wishlist.length ? ` (${wishlist.length})` : ""}`, small)}
            {link("/size-guide", "Size guide", small)}
            {link("/shipping", "Shipping and returns", small)}
            {link("/faq", "Questions", small)}
            {link("/contact", "Contact", small)}
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
