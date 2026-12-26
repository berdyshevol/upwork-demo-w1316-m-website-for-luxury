import { makeRef, parseRef, type Product, type Selection } from "./catalog";
import { SIZE_CHART, sizeForWrist } from "./options";

/** The visitor's wrist, in eighths of an inch: 48 is 6 in. Whole numbers, so nothing drifts. */
export const WRIST = { min: 40, max: 56, start: 48 } as const;
export type SizeId = (typeof SIZE_CHART)[number]["id"];

/** A cookie or a form value. Anything that is not a wrist on the scale is no wrist at all. */
export function cleanWrist(raw: unknown): number | null {
  const n = typeof raw === "string" && /^\d{2}$/.test(raw) ? Number(raw) : raw;
  return typeof n === "number" && Number.isInteger(n) && n >= WRIST.min && n <= WRIST.max ? n : null;
}
/** Nearest point on the scale. */
export const snapWrist = (inches: number) => Math.min(WRIST.max, Math.max(WRIST.min, Math.round(inches * 8)));

const parts = (eighths: number) => ({ whole: eighths >> 3, rest: eighths & 7 });
/** "6⅝", for the eye. */
export const wristText = (e: number) => { const { whole, rest } = parts(e); return whole + ["", "⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"][rest]; };
/** "6 5/8", for the ear. */
export const wristSpoken = (e: number) => { const { whole, rest } = parts(e); return whole + ["", " 1/8", " 1/4", " 3/8", " 1/2", " 5/8", " 3/4", " 7/8"][rest]; };

const row = (id: string) => SIZE_CHART.find((s) => s.id === id)!;
/** Middle of a size's range: where the mandrel goes when a size button is pressed. */
export const wristOfSize = (id: string) => Math.round((row(id).wristFrom + row(id).wristTo) * 4);
/** The one size table, asked in eighths. Every wrist on the scale has a size. */
export const sizeOfWrist = (e: number) => sizeForWrist(e / 8)!;

export interface Fit {
  /** The size to buy, or null when nothing on offer is large enough. */
  size: SizeId | null;
  /** The size this wrist asks for. */
  wanted: (typeof SIZE_CHART)[number];
  label: string;
  /** Inside length to draw, in inches. */
  inside: number;
  loose: boolean;
  /** Said under the reading line when the design has no exact size. */
  note: string;
}
export const offeredSizes = (p: Product) => SIZE_CHART.filter((s) => p.options.size?.includes(s.id));

/** The size of this design for a wrist: exact, else the smallest one that is large enough. */
export function fitFor(p: Product, eighths: number): Fit {
  const wanted = sizeOfWrist(eighths), sizes = offeredSizes(p);
  const s = sizes.find((x) => x.inside >= wanted.inside);
  if (!s) {
    const top = sizes[sizes.length - 1] ?? wanted;
    return { size: null, wanted, label: top.label, inside: top.inside, loose: false, note: `Not made in ${wanted.label}. The largest is ${top.label}, for wrists up to ${wristText(top.wristTo * 8)} in.` };
  }
  const loose = s.id !== wanted.id;
  return { size: s.id, wanted, label: s.label, inside: s.inside, loose, note: loose ? `${s.label}, a loose fit. This design is not made in ${wanted.label}.` : "" };
}

/** The selection a wrist leads to. Pieces without sizes pass through untouched. */
export const inSize = (p: Product, sel: Selection, eighths: number | null): Selection =>
  eighths === null || !p.options.size ? sel : { ...sel, size: fitFor(p, eighths).size ?? offeredSizes(p).at(-1)!.id };
export const refInSize = (ref: string, eighths: number | null) => {
  const item = parseRef(ref);
  return item ? makeRef(item.product, inSize(item.product, item.sel, eighths)) : ref;
};

/** Where the slider starts. A size in the address wins; the saved wrist is kept if it falls in that size. */
export function startWrist(p: Product, saved: number | null, asked?: string): number {
  if (asked && p.options.size?.includes(asked)) return saved !== null && fitFor(p, saved).size === asked ? saved : wristOfSize(asked);
  return saved ?? WRIST.start;
}

/** Beads on the cord: the inside length, plus the turn round the beads' own thickness. */
export function beadCount(p: Product, inside: number): number {
  const { size, shape } = p.strand;
  return Math.round((inside * 25.4 + Math.PI * size) / (shape === "disc" ? DISC_MM : size));
}
/** Clay discs are 1 mm thick. */
export const DISC_MM = 1;

