"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES, CATEGORY_IDS, formatPrice } from "@/lib/catalog";
import { bundleHref, STACKS, totalOf } from "@/lib/bundles";
import { setFor } from "@/lib/offer";
import { lineSrcSet, MENU_LINES } from "@/lib/renders";
import { BEAD_IDS, BEADS, FAMILIES } from "@/lib/beads";
import { BRAND } from "@/lib/site";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SetPicture } from "./picture";
import { WristLine } from "./wrist-line";
import { HeartIcon } from "./wish-button";
import { SearchDialog } from "./search-dialog";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/stacks", label: "Stacks" },
  { href: "/stack", label: "Build a stack" },
  { href: "/gifts", label: "Gifts" },
  { href: "/about", label: "About" },
];
const MATERIALS = (["gold", "silver", "pearl", "stone"] as const).map((id) => ({ href: `/shop?${id === "gold" || id === "silver" ? "metal" : "stone"}=${BEAD_IDS.filter((b) => BEADS[b].family === id).join(",")}`, label: FAMILIES[id], picture: lineSrcSet(MENU_LINES[id], "crop").split(" ")[0] }));
const TYPES = [{ href: "/shop", label: "All jewelry" }, ...CATEGORY_IDS.map((id) => ({ href: `/shop/${id}`, label: CATEGORIES[id].label }))];

/** A number is news only above zero. At zero it is kept for screen readers. */
function Count({ n, label, testId, className }: { n: number; label?: string; testId: string; className?: string }) {
  return <span data-testid={testId} aria-label={label} className={cn(n ? className : "sr-only")}>{n}</span>;
}

export function Header() {
  const { cart, stack, wishlist, setCartOpen } = useShop();
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const look = () => setScrolled(scrollY > 4);
    look();
    addEventListener("scroll", look, { passive: true });
    return () => removeEventListener("scroll", look);
  }, []);
  const count = cart.reduce((n, l) => n + l.qty, 0);
  const icon = "flex h-11 min-w-11 items-center justify-center gap-1.5 hover:text-soft";
  const here = (href: string) => (path === href || path.startsWith(`${href}/`) ? ("page" as const) : undefined);
  return (
    <header className={cn("sticky top-0 z-40 border-b bg-page transition-colors duration-fast", scrolled ? "border-line" : "border-page")}>
      <div className="mx-auto flex h-[3.4375rem] max-w-shop items-center justify-between gap-4 px-gutter max-sm:px-3 lg:h-[3.9375rem]">
        <div className="flex flex-1 items-center">
          <MobileMenu />
          <nav aria-label="Main" className="hidden items-center gap-5 whitespace-nowrap lg:flex xl:gap-7">
            <ShopMenu here={here("/shop") ?? here("/product")} />
            {NAV.map((l) => (
              <Link key={l.href} href={l.href} aria-current={here(l.href)} className={cn("nav-link", l.href === "/about" && "max-xl:hidden")}>
                <span>{l.label}</span>
                {l.href === "/stack" && <Count n={stack.length} label={`${stack.length} in your stack`} testId="stack-count" className="flex h-6 min-w-6 items-center justify-center rounded-full border border-edge px-1 text-sm leading-none" />}
              </Link>
            ))}
          </nav>
        </div>
        <Link href="/" className="flex min-h-11 items-center font-serif text-[1.75rem] leading-none lg:text-[2rem]" aria-label={`${BRAND} home`}>{BRAND}</Link>
        <div className="flex flex-1 items-center justify-end">
          <SearchDialog className={icon} />
          <Link href="/wishlist" className={cn(icon, "hidden sm:flex")} aria-label={`Wishlist, ${wishlist.length} saved`}>
            <HeartIcon filled={wishlist.length > 0} />
          </Link>
          <button onClick={() => setCartOpen(true)} className={icon} aria-label={`Open bag, ${count} ${count === 1 ? "piece" : "pieces"}`}>
            <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M5 8.5h14l1 11.5H4L5 8.5Z" /><path d="M8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5" /></svg>
            <Count n={count} testId="cart-count" className="min-w-4 text-sm" />
          </button>
        </div>
      </div>
    </header>
  );
}

function ShopMenu({ here }: { here?: "page" }) {
  const [open, setOpen] = useState(false);
  const { wrist } = useShop();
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
  const close = () => setOpen(false), stack = STACKS[0];
  const under = "underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-fast group-hover:decoration-ink";
  return (
    <div ref={root} onBlur={(e) => { if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button aria-expanded={open} aria-controls="shop-menu" aria-current={here} onClick={() => setOpen(!open)} className="nav-link gap-1.5">
        <span>Shop</span>
        <svg viewBox="0 0 10 6" width="9" height="6" aria-hidden className={cn("transition-transform duration-fast", open && "rotate-180")}><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" /></svg>
      </button>
      {open && (
        <div id="shop-menu" className="appear absolute inset-x-0 top-full whitespace-normal border-b border-line bg-raised">
          <div className="mx-auto max-w-shop px-gutter pb-10 pt-8">
            <div className="grid grid-cols-12 gap-x-12">
              <ul className="col-span-4">
                {TYPES.map((l) => <li key={l.href}><Link href={l.href} onClick={close} className="group flex min-h-12 items-center font-serif text-[1.75rem] leading-tight"><span className={under}>{l.label}</span></Link></li>)}
              </ul>
              <ul className="col-span-4">
                {MATERIALS.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} onClick={close} className="group flex min-h-[3.75rem] items-center gap-5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={l.picture} alt="" width={160} height={48} className="h-12 w-40 shrink-0 object-cover" />
                      <span className={under}>{l.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={bundleHref(stack)} onClick={close} className="group col-span-4 -mt-4 block">
                <SetPicture bundle={stack} decorative sizes="24vw" className="max-h-60 object-contain" />
                <span className="mt-1 flex items-baseline justify-between gap-4"><span className={cn("font-serif text-name", under)}>{stack.name}</span><span>{formatPrice(totalOf(setFor(stack.pieces, wrist).buy))}</span></span>
              </Link>
            </div>
            <WristLine onNavigate={close} className="mt-6 border-t border-line pt-4" />
          </div>
        </div>
      )}
    </div>
  );
}

function MobileMenu() {
  const { stack, wishlist } = useShop();
  const [open, setOpen] = useState(false);
  const link = (href: string, label: string, className: string) => (
    <SheetClose asChild key={href}><Link href={href} className={className}>{label}</Link></SheetClose>
  );
  const big = "flex min-h-[3.25rem] items-center text-[1.75rem] leading-tight tracking-[-0.01em]";
  const small = "flex min-h-11 items-center text-soft";
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="-ml-1 flex h-11 w-11 flex-col items-center justify-center lg:hidden" aria-label="Open menu">
        <span className="block h-px w-6 bg-lacquer" />
        <span className="mt-1.5 block h-px w-6 bg-lacquer" />
      </SheetTrigger>
      <SheetContent side="left" className="w-full max-w-none overflow-y-auto overscroll-contain px-gutter py-5 sm:px-gutter sm:py-5">
        <SheetTitle className="flex min-h-9 items-center text-sm text-soft">Menu</SheetTitle>
        <nav aria-label="Main" className="mt-4">
          {link("/shop", "Shop all jewelry", big)}
          <div className="mb-2 grid grid-cols-2">{TYPES.slice(1).map((l) => link(l.href, l.label, small))}</div>
          {link("/stacks", "Stacks", big)}
          {link("/stack", `Build a stack${stack.length ? ` (${stack.length})` : ""}`, big)}
          {link("/gifts", "Gifts", big)}
          {link("/about", "About", big)}
          <div className="mt-3 grid grid-cols-2 border-t border-line pt-3">
            {link("/wishlist", `Wishlist${wishlist.length ? ` (${wishlist.length})` : ""}`, small)}
            {link("/size-guide", "Size guide", small)}
            {link("/shipping", "Shipping and returns", small)}
            {link("/faq", "Questions", small)}
            {link("/contact", "Contact", small)}
          </div>
        </nav>
        <WristLine onNavigate={() => setOpen(false)} className="mt-3 border-t border-line pt-3" />
      </SheetContent>
    </Sheet>
  );
}
