"use client";
import { BEADS, isMetal, type BeadId } from "@/lib/beads";
import { completeSelection, metalOf, type Product, type Selection } from "@/lib/catalog";
import { macroId, macroMm, macroSrcSet } from "@/lib/renders";
import { patternOf } from "@/lib/strand";
import { TurnPicture } from "./turn-picture";
import { cn } from "@/lib/utils";

const count = (n: number, id: BeadId) => `${n} ${BEADS[id].label} ${id === "clay" ? (n > 1 ? "discs" : "disc") : n > 1 ? "beads" : "bead"}`;
/** "6 freshwater pearl beads, then 1 14k gold-filled bead": the beads in the order they are strung. */
function inOrder(p: Product, sel: Selection) {
  const beads = patternOf(p, sel), runs: [BeadId, number][] = [];
  for (const b of beads) { const last = runs.at(-1); if (last?.[0] === b) last[1]++; else runs.push([b, 1]); }
  if (p.strand.drop) return `the pair lying side by side, each with one ${BEADS[beads[0]].label} and four small ${BEADS[metalOf(sel)].label} beads`;
  if (p.options.initial) return `${BEADS[beads[0]].label} beads on both sides of a disc engraved with the letter ${completeSelection(p, sel).initial}`;
  return runs.length > 1 ? `${runs.map(([b, n]) => count(n, b)).join(", then ")}, repeated` : `${BEADS[beads[0]].label} ${p.strand.shape === "disc" ? "discs" : "beads"} in a row`;
}

/** The same beads again at about ten times their size, edge to edge. A still picture from our own renderer. */
export function EnlargedStrip({ product: p, sel }: { product: Product; sel: Selection }) {
  const families = new Set(patternOf(p, sel).filter((b) => !isMetal(b)).map((b) => BEADS[b].family));
  const vary = families.has("clay") ? " Real clay discs vary." : families.size ? " Real pearls and stones vary." : "";
  const share = (view: "desk" | "phone") => `${(1000 / macroMm(p, view)).toFixed(3)}%`; // 10 mm, as a part of the picture's width
  return (
    <section aria-label="Close up" data-testid="strip" className="mt-[72px] lg:mt-[120px]">
      <div className={cn("relative mx-auto", p.strand.drop && "max-w-[1680px]")} style={{ "--p": share("phone"), "--d": share("desk") } as React.CSSProperties}>
        <TurnPicture
          shot={{ id: macroId(p, sel), srcSet: macroSrcSet(p, sel, "desk"), phone: macroSrcSet(p, sel, "phone") }} slug={p.slug} sizes="100vw"
          alt={`Enlarged: ${inOrder(p, sel)}`} shape="aspect-[4/3] max-h-[560px] object-cover sm:aspect-[3/1]" className="strip-fade"
        />
        <div className="absolute inset-x-0 bottom-3 text-sm text-soft lg:bottom-5">
          <div className="flex items-end">
            {/* The mark starts at the page's margin and is as long as 10 mm are in the picture. */}
            <div data-testid="ten-mm" className={cn("w-[var(--p)] shrink-0 sm:w-[var(--d)]", p.strand.drop ? "ml-gutter" : "ml-[var(--edge)]")}><span aria-hidden className="mb-1 block h-[7px] border border-t-0 border-ink" />10 mm</div>
            <p className="ml-8 mr-gutter hidden sm:block">Drawn to scale by us, not photographed.{vary}</p>
          </div>
        </div>
      </div>
      <p className="px-gutter pt-1 text-sm text-soft sm:hidden">Drawn to scale by us, not photographed.{vary}</p>
    </section>
  );
}
