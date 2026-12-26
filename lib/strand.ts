import type { BeadId } from "./beads";
import { metalOf, completeSelection, type Product, type Selection } from "./catalog";
import { beadCount, DISC_MM, fitFor, WRIST } from "./wrist";

/** One bracelet as the stage needs it: plain data, no renderer. */
export interface StrandSpec {
  key: string;
  pitch: number;
  r: number;
  disc: boolean;
  letter?: string;
  beads: BeadId[];
  /** Beads on the cord for every eighth of an inch of wrist from 5 to 7 in. */
  counts: number[];
}

export const patternOf = (p: Product, sel: Selection): BeadId[] => p.strand.pattern.map((b) => (b === "metal" ? metalOf(sel) : (b as BeadId)));

export function strandOf(p: Product, sel: Selection, key = p.slug): StrandSpec {
  const full = completeSelection(p, sel), disc = p.strand.shape === "disc";
  return {
    key, disc,
    pitch: disc ? DISC_MM : p.strand.size,
    r: p.strand.size / 2,
    letter: full.initial,
    beads: patternOf(p, full),
    counts: Array.from({ length: WRIST.max - WRIST.min + 1 }, (_, i) => beadCount(p, fitFor(p, WRIST.min + i).inside)),
  };
}
