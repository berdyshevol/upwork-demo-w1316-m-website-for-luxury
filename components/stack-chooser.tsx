"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bundleHref, itemsOf, STACKS, totalOf } from "@/lib/bundles";
import { formatPrice } from "@/lib/catalog";
import { addLabel, setFor } from "@/lib/offer";
import { sizeOfWrist, WRIST, wristText } from "@/lib/wrist";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { BigSetPicture } from "./picture";
import { useShop } from "./shop-provider";
import { WhenNear } from "./when-near";
import { WristSlider } from "./wrist-slider";
import { cn } from "@/lib/utils";

/** One large picture and the four stacks to choose from. The whole stack can be bought from here. */
export function StackChooser() {
  const { wrist, setWrist, addToCart } = useShop();
  const [slug, setSlug] = useState(STACKS[0].slug);
  const [asking, setAsking] = useState(false);
  const [trying, setTrying] = useState<number>(WRIST.start);
  const stack = STACKS.find((s) => s.slug === slug)!, set = setFor(stack.pieces, wrist), tried = setFor(stack.pieces, trying);

  // The other three pictures wait until somebody is really here to choose.
  const picture = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } });
    io.observe(picture.current!);
    return () => io.disconnect();
  }, []);

  return (
    <section aria-labelledby="decided" data-testid="stack-chooser" className="mx-auto max-w-shop px-gutter pt-section">
      <noscript><style>{".choose { display: none }"}</style></noscript>
      <div className="flex items-baseline justify-between gap-6">
        <h2 id="decided" className="text-section">Stacks, already decided</h2>
        <Link href="/stacks" className="link inline-flex min-h-11 shrink-0 items-center">All stacks</Link>
      </div>
      <div className="grid gap-x-6 lg:mt-4 xl:gap-x-12 lg:grid-cols-12 lg:items-center">
        <div ref={picture} data-testid="stack-picture" className="relative -mx-gutter h-[300px] sm:mx-auto sm:aspect-[6/5] sm:h-auto sm:max-w-[36rem] lg:order-2 lg:col-span-7 lg:mx-0 lg:max-w-none">
          {STACKS.map((s, i) => (i === 0 || seen) && (
            <div key={s.slug} aria-hidden={s.slug !== slug} className={cn("absolute inset-0 transition-opacity duration-state ease-out", s.slug !== slug && "opacity-0")}>
              <WhenNear className="h-full"><BigSetPicture bundle={s} /></WhenNear>
            </div>
          ))}
        </div>
        <div className="lg:order-1 lg:col-span-5">
          <fieldset className="choose">
            <legend className="sr-only">Choose a stack</legend>
            {STACKS.map((s) => (
              <label key={s.slug} className={cn("flex min-h-12 cursor-pointer items-center font-serif text-name-lg underline decoration-transparent decoration-1 underline-offset-[0.16em] transition-colors duration-fast lg:min-h-[4.25rem]", "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lacquer", s.slug === slug ? "text-ink decoration-ink" : "text-soft hover:text-ink")}>
                <input type="radio" name="stack" value={s.slug} checked={s.slug === slug} onChange={() => { setSeen(true); setSlug(s.slug); }} className="sr-only" />
                {s.name}
              </label>
            ))}
          </fieldset>
          <noscript>
            <ul>{STACKS.map((s) => <li key={s.slug}><Link href={bundleHref(s)} className="flex min-h-12 items-center font-serif text-name-lg">{s.name}</Link></li>)}</ul>
          </noscript>
          <div className="choose">
            <div aria-live="polite" className="mt-4 min-h-12 text-soft lg:mt-6 lg:min-h-0">
              <p data-testid="stack-pieces">{itemsOf(stack.pieces).map((i) => i.product.name).join(", ")}</p>
              {set.said && <p data-testid="stack-missing" className="mt-1 text-ink">{set.said}</p>}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 lg:mt-6">
              <Button size="lg" className="max-sm:w-full" disabled={!set.buy.length} onClick={() => { if (wrist === null) setAsking(true); else addToCart(set.buy); }}>
                {addLabel(set.buy.length, set.pieces.length)}, {formatPrice(totalOf(set.buy))}
              </Button>
              <Link href={bundleHref(stack)} className="link inline-flex min-h-11 items-center">See the stack</Link>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="max-w-md">
          <DialogTitle className="pr-12 font-serif text-3xl">Your wrist</DialogTitle>
          <DialogDescription className="mt-1 text-soft">Every bracelet in {stack.name} is strung to it.</DialogDescription>
          <p data-testid="dialog-size" className="mt-6 text-read font-medium">{wristText(trying)} in wrist: {sizeOfWrist(trying).label}</p>
          <div className="mt-3"><WristSlider value={trying} onChange={setTrying} label="Wrist" /></div>
          <p aria-live="polite" className="mt-3 min-h-6">{tried.said}</p>
          <Button size="lg" className="mt-3 w-full" disabled={!tried.buy.length} onClick={() => { setAsking(false); setWrist(trying); addToCart(tried.buy); }}>
            Add {tried.buy.length < tried.pieces.length ? `${tried.buy.length} of ${tried.pieces.length}` : tried.pieces.length} to bag, {formatPrice(totalOf(tried.buy))}
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
