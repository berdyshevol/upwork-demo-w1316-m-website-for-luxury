"use client";
import Link from "next/link";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function MobileNav() {
  const links = [
    ["/", "Home"],
    ["/shop", "Shop the collection"],
    ["/stack", "Build your stack"],
    ["/settings", "AI settings"],
  ];
  return (
    <Sheet>
      <SheetTrigger className="md:hidden" aria-label="Open menu">
        <span className="block h-px w-6 bg-espresso" />
        <span className="mt-1.5 block h-px w-6 bg-espresso" />
      </SheetTrigger>
      <SheetContent>
        <SheetTitle className="eyebrow">Menu</SheetTitle>
        <nav className="mt-12 flex flex-col gap-6">
          {links.map(([href, label]) => (
            <SheetClose asChild key={href}>
              <Link href={href} className="font-serif text-3xl font-light normal-case tracking-normal">
                {label}
              </Link>
            </SheetClose>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
