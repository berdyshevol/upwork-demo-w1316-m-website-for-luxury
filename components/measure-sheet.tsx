"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Product } from "@/lib/catalog";
import { OPTIONS, RING_MM, SIZE_CHART } from "@/lib/options";
import { fitFor, wristText, type SizeId } from "@/lib/wrist";
import { choiceClass } from "./option-picker";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { OutsideRange, WristSlider } from "./wrist-slider";
import { cn } from "@/lib/utils";

const cm = (inches: number) => (inches * 2.54).toFixed(1);

/** A link to the size guide that opens the short version on the spot. Without JavaScript it is simply the link.
 *  Nothing changes on the page until "Use this size", or until a row is pressed where there is no such button. */
function Sheet({ title, intro, label = "How to measure", className, onOpen, onUse, focusAfter, children }: {
  title: string; intro: string; label?: string; className?: string; onOpen?: () => void; onUse?: () => void;
  /** Where the focus goes when the link is no longer there. */ focusAfter?: string; children: React.ReactNode | ((close: () => void) => React.ReactNode);
}) {
  const [open, setOpen] = useState(false), link = useRef<HTMLAnchorElement>(null);
  const back = (e: Event) => { e.preventDefault(); (link.current?.offsetParent || !focusAfter ? link.current : document.querySelector<HTMLElement>(focusAfter))?.focus({ preventScroll: true }); };
  return (
    <>
      <Link
        ref={link} href="/size-guide" aria-haspopup="dialog" className={cn("link inline-flex min-h-11 items-center text-sm text-ink", className)}
        onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onOpen?.(); setOpen(true); }}
      >
        {label}
      </Link>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent sheet className="max-w-lg sm:p-8" data-testid="measure-sheet" onCloseAutoFocus={back}>
          <DialogTitle className="pr-12 font-serif text-3xl">{title}</DialogTitle>
          <DialogDescription className="mt-2 text-soft">{intro}</DialogDescription>
          {typeof children === "function" ? children(() => setOpen(false)) : children}
          {onUse && <Button size="lg" className="mt-4 w-full" onClick={() => { onUse(); setOpen(false); }}>Use this size</Button>}
          <Link href="/size-guide" className="link mt-1 flex min-h-11 items-center justify-center text-sm">The full size guide</Link>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function MeasureWrist({ product, wrist, onUse }: { product: Product; wrist: number; onUse: (eighths: number) => void }) {
  const [trying, setTrying] = useState(wrist), fit = fitFor(product, trying);
  return (
    <Sheet title="Measure your wrist" intro="A strip of paper and a ruler are enough." onOpen={() => setTrying(wrist)} onUse={() => onUse(trying)}>
      <ol className="mt-3 list-decimal space-y-1 pl-5">
        <li>Wrap the strip around your wrist, just below the bone. Snug, not tight.</li>
        <li>Mark where it meets its own end.</li>
        <li>Lay it flat and measure up to the mark.</li>
      </ol>
      <p data-testid="measure-size" className="mt-5 text-read font-medium">{wristText(trying)} in wrist: {fit.label}</p>
      <p className="text-soft">{cm(trying / 8)} cm. {fit.label} is {fit.inside} in ({cm(fit.inside)} cm) inside.</p>
      {fit.note && <p className="text-soft">{fit.note}</p>}
      <div className="mt-2"><WristSlider value={trying} onChange={setTrying} label="Wrist" size={fit.label} plain /></div>
      <p className="mt-3">Between two sizes? Take the larger one.</p>
      <div className="mt-1"><OutsideRange piece={product.slug} /></div>
    </Sheet>
  );
}

export function MeasureRing({ size, offered, onUse }: { size: string; offered: string[]; onUse: (id: string) => void }) {
  const [trying, setTrying] = useState(size);
  return (
    <Sheet title="Find your ring size" intro="Measure across the inside of a ring that fits." onOpen={() => setTrying(size)} onUse={() => onUse(trying)}>
      <fieldset className="mt-4">
        <legend className="sr-only">Ring size</legend>
        {OPTIONS.ring.values.filter((v) => offered.includes(v.id)).map((v) => (
          <label key={v.id} className="group relative flex min-h-11 cursor-pointer items-center justify-between focus-inside">
            <input type="radio" name="measure-ring" value={v.id} checked={trying === v.id} onChange={() => setTrying(v.id)} className="sr-only" />
            <span className={choiceClass(trying === v.id)}>{v.label}</span><span className={trying === v.id ? "" : "text-soft"}>{RING_MM[v.id].toFixed(1)} mm</span>
          </label>
        ))}
      </fieldset>
    </Sheet>
  );
}

/** Across the inside of a bracelet that lies flat, in whole millimetres. */
export const acrossMm = (inside: number) => Math.round((inside * 25.4) / Math.PI);

/** For a gift: her size from a bracelet she already wears. Pressing a row chooses it. */
export function MeasureBracelet({ hidden, onUse, focusAfter }: { hidden: boolean; onUse: (id: SizeId) => void; focusAfter: string }) {
  return (
    <Sheet title="Measure one she already wears" label="Measure one she already wears" className={cn("text-base", hidden && "hidden")} focusAfter={focusAfter} intro="Lay the bracelet flat, as a circle. Measure straight across the inside, from bead to bead, and choose the nearest.">
      {(close) => (
        <>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {SIZE_CHART.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => { onUse(s.id); close(); }} className="group flex min-h-14 w-full items-center justify-between gap-4 text-left">
                  <span className="font-medium group-hover:underline group-hover:underline-offset-[6px]">{s.label}</span><span className="text-soft">about {acrossMm(s.inside)} mm</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4">Between two sizes, the larger one is better.</p>
        </>
      )}
    </Sheet>
  );
}
