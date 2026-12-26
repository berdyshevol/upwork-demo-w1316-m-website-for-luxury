"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Product } from "@/lib/catalog";
import { OPTIONS, RING_MM } from "@/lib/options";
import { fitFor, wristText } from "@/lib/wrist";
import { choiceClass } from "./option-picker";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { OutsideRange, WristSlider } from "./wrist-slider";

const cm = (inches: number) => (inches * 2.54).toFixed(1);

/** A link to the size guide that opens the short version on the spot. Without JavaScript it is simply the link.
 *  Nothing changes on the page until "Use this size". */
function Sheet({ title, intro, onOpen, onUse, children }: { title: string; intro: string; onOpen: () => void; onUse: () => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false), link = useRef<HTMLAnchorElement>(null);
  return (
    <>
      <Link
        ref={link} href="/size-guide" aria-haspopup="dialog" className="link inline-flex min-h-11 items-center text-sm text-ink"
        onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onOpen(); setOpen(true); }}
      >
        How to measure
      </Link>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent sheet className="max-w-lg sm:p-8" data-testid="measure-sheet" onCloseAutoFocus={(e) => { e.preventDefault(); link.current?.focus({ preventScroll: true }); }}>
          <DialogTitle className="pr-12 font-serif text-3xl">{title}</DialogTitle>
          <DialogDescription className="mt-2 text-soft">{intro}</DialogDescription>
          {children}
          <Button size="lg" className="mt-4 w-full" onClick={() => { onUse(); setOpen(false); }}>Use this size</Button>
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
      <div className="mt-1"><OutsideRange /></div>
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
