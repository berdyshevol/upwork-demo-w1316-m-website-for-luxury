"use client";
import { useState } from "react";
import { BeadArt } from "./bead-art";
import type { Bracelet } from "@/lib/catalog";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const LABELS = { ring: "On the wrist", line: "Laid flat", macro: "Bead detail" } as const;

export function ProductGallery({ b }: { b: Bracelet }) {
  const [active, setActive] = useState(b.images[0]);
  return (
    <div>
      <Dialog>
        <DialogTrigger asChild>
          <button data-testid="product-hero-image" className="group relative block aspect-square w-full cursor-zoom-in bg-linen" aria-label={`Enlarge ${b.name} image`}>
            <BeadArt b={b} view={active} className="h-full w-full p-6 transition-transform duration-700 group-hover:scale-[1.03]" />
            <span className="absolute bottom-4 right-4 text-[10px] uppercase tracking-[0.2em] text-taupe">Click to enlarge</span>
          </button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle className="font-serif text-2xl">{b.name} · {LABELS[active]}</DialogTitle>
          <BeadArt b={b} view={active} className="mx-auto mt-4 aspect-square w-full max-w-[70vh]" />
        </DialogContent>
      </Dialog>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {b.images.map((v) => (
          <button
            key={v}
            onClick={() => setActive(v)}
            aria-label={`Show ${LABELS[v]}`}
            className={cn("aspect-square bg-linen transition-opacity", active === v ? "ring-1 ring-espresso" : "opacity-60 hover:opacity-100")}
          >
            <BeadArt b={b} view={v} className="h-full w-full p-2" />
          </button>
        ))}
      </div>
    </div>
  );
}
