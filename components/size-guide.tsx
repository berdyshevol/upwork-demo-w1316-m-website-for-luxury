"use client";
import Link from "next/link";
import { useState } from "react";
import { SIZE_CHART } from "@/lib/options";
import { sizeOfWrist, WRIST, wristText } from "@/lib/wrist";
import { buttonClass } from "@/components/ui/button";
import { OutsideRange, WristSlider } from "./wrist-slider";
import { useShop } from "./shop-provider";

const cm = (inches: number) => (inches * 2.54).toFixed(1);

/** The same slider as on the mandrel, and the same saved wrist. */
export function SizeFinder() {
  const { wrist: saved, setWrist } = useShop();
  const [here, setHere] = useState(saved ?? WRIST.start);
  const size = sizeOfWrist(here);
  return (
    <div>
      <p data-testid="size-advice" className="text-read font-medium">{wristText(here)} in wrist: {size.label}</p>
      <p className="mt-0.5 text-soft">{cm(here / 8)} cm. {size.label} is {size.inside} in inside, which leaves room for the beads to move.</p>
      <div className="mt-3"><WristSlider value={here} onChange={(w) => { setHere(w); setWrist(w); }} label={saved === null ? "Wrist" : "Your wrist"} /></div>
      <div className="mt-3"><OutsideRange /></div>
      <Link href={`/shop/bracelets?size=${size.id}`} onClick={() => setWrist(here)} className={buttonClass("primary", "lg", "mt-6")}>Shop in your size</Link>
    </div>
  );
}

export function SizeTable() {
  return (
    <table className="w-full text-left">
      <caption className="sr-only">Bracelet sizes</caption>
      <thead><tr className="border-b border-line text-soft"><th className="py-2 font-normal">Size</th><th className="py-2 font-normal">Wrist</th><th className="py-2 font-normal">Bracelet, inside</th></tr></thead>
      <tbody>
        {SIZE_CHART.map((s) => (
          <tr key={s.id} className="border-b border-line"><th scope="row" className="py-3 font-normal">{s.label}</th><td>{s.wristFrom} to {s.wristTo} in</td><td>{s.inside} in ({cm(s.inside)} cm)</td></tr>
        ))}
      </tbody>
    </table>
  );
}
