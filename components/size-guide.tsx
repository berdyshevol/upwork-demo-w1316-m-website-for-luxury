"use client";
import { useId, useState } from "react";
import { SIZE_CHART, sizeForWrist } from "@/lib/options";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const cm = (inches: number) => (inches * 2.54).toFixed(1);

/** Wrist measurement in, size out. `offered` limits the answer to sizes a product has. */
export function SizeFinder({ offered, action }: { offered?: string[]; action?: (size: string) => React.ReactNode }) {
  const id = useId();
  const [wrist, setWrist] = useState(5.75);
  const [fit, setFit] = useState<"close" | "regular" | "easy">("regular");
  const size = sizeForWrist(wrist, fit);
  const has = size && (!offered || offered.includes(size.id));
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between">
        <span>Your wrist</span>
        <span className="font-serif text-2xl">{wrist} in <span className="text-base text-taupe">({cm(wrist)} cm)</span></span>
      </label>
      <input id={id} type="range" min={5} max={7.5} step={0.125} value={wrist} onChange={(e) => setWrist(Number(e.target.value))} aria-valuetext={`${wrist} inches, ${cm(wrist)} centimetres`} className="mt-3 h-11 w-full accent-espresso" />
      <fieldset className="mt-2">
        <legend className="text-sm">How should it sit?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {([["close", "Close"], ["regular", "Just right"], ["easy", "Loose"]] as const).map(([v, label]) => (
            <label key={v} className="flex min-h-11 cursor-pointer items-center border border-espresso/25 px-4 text-sm has-[:checked]:border-espresso has-[:checked]:bg-espresso/[0.04] has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
              <input type="radio" name={`${id}-fit`} checked={fit === v} onChange={() => setFit(v)} className="sr-only" />{label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-6 bg-linen p-5" aria-live="polite" data-testid="size-advice">
        {size ? (
          <>
            <p className="font-serif text-2xl">{size.label}, {size.inside} in inside</p>
            {!has && <p className="mt-1 text-sm text-taupe">This piece is not made in that size.</p>}
          </>
        ) : (
          <p className="text-taupe">That is beyond the current size run, which goes up to a 7 in wrist.</p>
        )}
      </div>
      {has && action?.(size.id)}
    </div>
  );
}

export function SizeTable() {
  return (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">Bracelet sizes</caption>
      <thead><tr className="border-b border-sand text-taupe"><th className="py-2 font-normal">Size</th><th className="py-2 font-normal">Wrist</th><th className="py-2 font-normal">Bracelet, inside</th></tr></thead>
      <tbody>
        {SIZE_CHART.map((s) => (
          <tr key={s.id} className="border-b border-sand/60"><th scope="row" className="py-3 font-normal">{s.label}</th><td>{s.wristFrom} to {s.wristTo} in</td><td>{s.inside} in ({cm(s.inside)} cm)</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export function SizeGuideDialog({ offered, onPick }: { offered: string[]; onPick: (size: string) => void }) {
  return (
    <Dialog>
      <DialogTrigger className="-my-3 min-h-11 text-sm underline underline-offset-4">Find my size</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogTitle className="font-serif text-3xl">Find your size</DialogTitle>
        <DialogDescription className="mb-6 mt-2 text-sm text-taupe">Wrap a tape or a strip of paper around your wrist, just below the bone, and read off the length.</DialogDescription>
        <SizeFinder offered={offered} action={(size) => <DialogClose asChild><Button size="lg" className="mt-4 w-full" onClick={() => onPick(size)}>Use this size</Button></DialogClose>} />
        <div className="mt-8"><SizeTable /></div>
      </DialogContent>
    </Dialog>
  );
}
