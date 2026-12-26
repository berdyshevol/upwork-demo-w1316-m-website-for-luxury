"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type Ref, type RefObject } from "react";
import { BEADS, type BeadId } from "@/lib/beads";
import { beadSizesOf, formatPrice, isAvailable, optionsOf, priceOf, productHref, type Product, type Selection } from "@/lib/catalog";
import { RING_MM, type OptionId } from "@/lib/options";
import { POLICY } from "@/lib/site";
import { BeadPicture } from "./bead-tray";
import { choiceClass } from "./option-picker";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

/** The one place where a piece is chosen and bought. A phone gets one column, with the button before the
 *  metals; a wide screen gets three: what it is made of, how large it is, what it costs. */
export function BuyingRow({ reading, note, price, pieces = 1, control, letter, metals, beads, label, disabled, onBuy, buy, className }: {
  reading: string; note?: string; price: number; /** How many pieces the price is for. */ pieces?: number;
  control?: React.ReactNode; letter?: React.ReactNode; metals: React.ReactNode; beads?: React.ReactNode;
  label: string; disabled: boolean; onBuy: () => void; buy: Ref<HTMLDivElement>; className?: string;
}) {
  return (
    <div data-testid="buying-row" className={cn("mx-auto grid max-w-shop grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-gutter pt-3 lg:grid-cols-12 lg:gap-x-10 lg:pt-6 lg:[reading-flow:grid-columns] xl:gap-x-14", className)}>
      <div className="min-h-[2.75rem] lg:col-start-5 lg:col-end-10 lg:min-h-0">
        <p data-testid="reading" className="font-medium max-[359px]:text-base sm:text-read lg:text-lg xl:text-read">{reading}</p>
        {note && <p data-testid="fit-note" className="text-sm text-soft">{note}</p>}
      </div>
      <p className="text-right lg:col-start-10 lg:col-end-13 lg:row-start-1 lg:flex lg:items-baseline lg:justify-between lg:gap-3 lg:text-left">
        <span data-testid="product-price" className="text-read font-medium">{formatPrice(price)}</span>
        {pieces > 1 && <span data-testid="pieces" className="block text-sm text-soft">{pieces} pieces</span>}
      </p>
      {control && <div className="col-span-2 lg:col-start-5 lg:col-end-10 lg:row-span-3 lg:row-start-2">{control}</div>}
      {letter && <div className="col-span-2 mb-2 mt-1 lg:col-start-1 lg:col-end-5 lg:row-start-3 lg:mb-0 lg:mt-0">{letter}</div>}
      <div className="col-span-2 mt-1 lg:col-start-10 lg:col-end-13 lg:row-span-3 lg:row-start-2 lg:mt-3">
        <div ref={buy}><Button size="lg" className="w-full px-4" disabled={disabled} onClick={onBuy}>{label}</Button></div>
        <p className="mt-2 text-sm text-soft">{disabled ? "Not available to order right now." : <><span className="inline-block">Leaves in {POLICY.dispatch}.</span> <span className="inline-block">{POLICY.returnDays}-day returns.</span></>}</p>
      </div>
      <div className={cn("col-span-2 mt-4 lg:col-start-1 lg:col-end-5 lg:row-span-2 lg:row-start-1 lg:mt-0")}>{metals}</div>
      {beads && <div className="col-span-2 mt-2 lg:col-start-1 lg:col-end-5 lg:row-start-3 lg:mt-0">{beads}</div>}
    </div>
  );
}

const readable = (p: Product, sel: Selection) => (isAvailable(p, sel) ? formatPrice(priceOf(p, sel)) : "Sold out");

/** The metals as beads from the tray. Where they differ in price, each says its own before it is chosen. */
export function MetalChoice({ product: p, sel, onChange }: { product: Product; sel: Selection; onChange: (sel: Selection) => void }) {
  const metals = optionsOf(p).find((o) => o.id === "finish")?.values ?? [];
  if (!metals.length) {
    // Nothing to choose: the beads it is made of, on a wide screen, where their column would stand empty.
    const ids = [...new Set(p.strand.pattern)] as BeadId[];
    return <ul className="max-lg:hidden">{ids.map((id) => <li key={id} className="flex min-h-11 items-center gap-2.5"><BeadPicture id={id} eager className="[--b:34px]" />{BEADS[id].name}, {p.strand.size} mm {p.strand.shape === "disc" ? "discs" : "beads"}</li>)}</ul>;
  }
  const differ = new Set(metals.map((m) => priceOf(p, { ...sel, finish: m.id }))).size > 1;
  return (
    <fieldset>
      <legend className="sr-only">Metal</legend>
      <div className="flex justify-between gap-2 max-[359px]:text-sm sm:justify-start sm:gap-10 lg:block">
        {metals.map((m) => {
          const now = { ...sel, finish: m.id }, on = sel.finish === m.id, out = !isAvailable(p, now), { name, label } = BEADS[m.id as BeadId];
          return (
            <label key={m.id} className="group relative flex min-h-11 cursor-pointer items-center gap-1.5 focus-inside min-[360px]:gap-2 lg:w-fit lg:gap-2.5 lg:pr-3">
              <input type="radio" name="pdp-finish" value={m.id} checked={on} onChange={() => onChange(now)} aria-label={label} className="sr-only" />
              <BeadPicture id={m.id as BeadId} eager className="[--b:34px]" />
              <span className="whitespace-nowrap leading-tight">
                <span className={choiceClass(on, out)}>{name}</span>
                {(differ || out) && <span className="mt-[3px] block text-sm leading-none text-soft">{readable(p, now)}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** The same design in another bead size is a design of its own, so this is a link, not a switch. */
export function BeadSizeChoice({ product: p, sel, onFollow }: { product: Product; sel: Selection; onFollow: () => void }) {
  const sizes = beadSizesOf(p);
  if (!sizes.length) return null;
  return (
    <ul aria-label="Bead size" className="flex flex-wrap gap-x-6 max-[359px]:text-sm">
      {sizes.map((q) => (
        <li key={q.slug}>
          {q.slug === p.slug
            ? <span aria-current="true" className="inline-flex min-h-11 items-center"><span className={choiceClass(true)}>{q.strand.size} mm beads</span></span>
            : <Link href={sisterHref(q, sel)} scroll={false} onClick={onFollow} className="group inline-flex min-h-11 items-center"><span className={choiceClass(false)}>{q.strand.size} mm beads, {readable(q, sel).toLowerCase()}</span></Link>}
        </li>
      ))}
    </ul>
  );
}
/** Always names the size: the wrist kept in the cookie may be another one. */
function sisterHref(q: Product, sel: Selection) {
  const href = productHref(q, sel);
  return !sel.size || href.includes("size=") ? href : `${href}${href.includes("?") ? "&" : "?"}size=${sel.size}`;
}

/** Nobody wants an A by accident: until a letter is picked, the page only says which one it shows. */
export function LetterChoice({ product: p, value, chosen, onChange, select }: { product: Product; value: string; chosen: boolean; onChange: (letter: string) => void; select: Ref<HTMLSelectElement> }) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      <label htmlFor="pdp-initial">Letter</label>
      <span className="relative">
        <select ref={select} id="pdp-initial" value={chosen ? value : ""} onChange={(e) => onChange(e.target.value)} className="h-11 cursor-pointer appearance-none [field-sizing:content] bg-transparent pr-6 underline decoration-1 underline-offset-[6px]">
          <option value="" disabled>Choose</option>
          {optionsOf(p).find((o) => o.id === "initial")!.values.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>
        <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden className="pointer-events-none absolute right-1 top-[18px]"><path d="M1.5 4 6 8.5 10.5 4" fill="none" stroke="currentColor" /></svg>
      </span>
      {!chosen && <span className="text-sm text-soft">Shown with the letter {value}</span>}
    </div>
  );
}

/** Length of a necklace, size of a ring: plain words, each with its own price where that differs. */
export function WordChoice({ product: p, option, sel, onChange, aside }: { product: Product; option: OptionId; sel: Selection; onChange: (sel: Selection) => void; aside?: React.ReactNode }) {
  const o = optionsOf(p).find((x) => x.id === option)!, differ = new Set(o.values.map((v) => priceOf(p, { ...sel, [option]: v.id }))).size > 1;
  return (
    <fieldset>
      <div className="flex min-h-11 items-center justify-between text-sm text-soft"><legend className="contents">{o.label}</legend>{aside}</div>
      <div className="flex flex-wrap justify-between gap-x-2 sm:justify-start sm:gap-x-10 lg:gap-x-8">
        {o.values.map((v) => {
          const now = { ...sel, [option]: v.id }, on = sel[option] === v.id;
          return (
            <label key={v.id} className="group relative flex min-h-11 min-w-11 cursor-pointer flex-col justify-center focus-inside">
              <input type="radio" name={`pdp-${option}`} value={v.id} checked={on} onChange={() => onChange(now)} className="sr-only" />
              <span className={cn("whitespace-nowrap leading-tight", choiceClass(on, !isAvailable(p, now)))}>{v.label}</span>
              {differ && <span className="mt-1 text-sm leading-none text-soft">{readable(p, now)}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
export const ringText = (id: string) => `${RING_MM[id].toFixed(1)} mm inside`;

/** Watches the main button. `hidden` is true whenever any part of it is out of sight, above or below, under
 *  the header, or under a picture that stays in view; `stuck` while that picture is held under the header. */
export function useBuyBar(buy: RefObject<HTMLDivElement | null>, held?: RefObject<HTMLDivElement | null>) {
  const [hidden, setHidden] = useState(false), [stuck, setStuck] = useState(false);
  useEffect(() => {
    let watch: IntersectionObserver[] = [];
    const start = () => {
      watch.forEach((w) => w.disconnect());
      const header = innerWidth >= 1024 ? 64 : 56, el = held?.current, css = el && getComputedStyle(el), sticky = css?.position === "sticky";
      const top = sticky ? Math.round(el!.offsetHeight + parseFloat(css!.top)) : header;
      const button = new IntersectionObserver((seen) => { const e = seen.at(-1)!; setHidden(!e.isIntersecting || e.intersectionRatio < 0.98); }, { rootMargin: `-${top}px 0px 0px 0px`, threshold: [0, 0.98, 1] });
      button.observe(buy.current!);
      watch = [button];
      if (!sticky) { setStuck(false); return; }
      // The mark stands where the visible part of the picture begins.
      const mark = new IntersectionObserver((seen) => { const e = seen.at(-1)!; setStuck(!e.isIntersecting && e.boundingClientRect.top < header + 1); }, { rootMargin: `-${header}px 0px 0px 0px` });
      mark.observe(el!.previousElementSibling!);
      watch.push(mark);
    };
    start();
    addEventListener("resize", start);
    return () => { removeEventListener("resize", start); watch.forEach((w) => w.disconnect()); };
  }, [buy, held]);
  return { hidden, stuck };
}

/** Phone: price, size and button at the bottom while the main button is out of sight. The page keeps room for it (see globals.css). */
export function BuyBar({ show, price, about, label, name, disabled, onBuy }: { show: boolean; price: number; about: string; label: string; /** What a screen reader hears, when the button says less. */ name?: string; disabled: boolean; onBuy: () => void }) {
  return (
    <div data-buy-bar data-testid="buy-bar" className={cn("fixed inset-x-0 bottom-0 z-30 border-t border-line bg-raised pb-[env(safe-area-inset-bottom)] lg:hidden", !show && "invisible")}>
      <div className="flex h-16 items-center gap-4 px-gutter">
        <p className="min-w-0 flex-1 leading-tight"><span data-testid="bar-price" className="block font-medium">{formatPrice(price)}</span><span className="block truncate text-sm text-soft">{about}</span></p>
        <Button disabled={disabled} onClick={onBuy} aria-label={name}>{label}</Button>
      </div>
    </div>
  );
}

/** The product name with the heart right behind its last letter, on whatever line that falls. */
export function NameLine({ children, heart, className }: { children: string; heart: React.ReactNode; className?: string }) {
  return (
    <div className={cn("font-serif text-title [text-wrap:balance]", className)}>
      <h1 data-testid="name" className="inline pr-[3.25rem] [font-size:inherit]">{children}</h1>
      <span className="-ml-12 inline-flex align-middle leading-none">{heart}</span>
    </div>
  );
}

