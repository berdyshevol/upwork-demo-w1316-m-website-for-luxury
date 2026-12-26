import type { BeadId } from "./beads";
import { completeSelection, metalOf, parseRef, PRODUCTS, type Product, type Selection } from "./catalog";
import { SIZE_CHART } from "./options";
import { strandOf, type StrandSpec } from "./strand";
import { beadCount, DISC_MM } from "./wrist";

// Our own pictures, drawn by scripts/render-stills.mjs and kept in public/renders.

/** File name of a variant: the design, its metal and its letter. Size does not change the picture. */
export function pictureId(p: Product, sel: Selection = {}): string {
  const s = completeSelection(p, sel);
  return [p.slug, s.finish, s.initial?.toLowerCase()].filter(Boolean).join("-");
}
export const CARD_WIDTHS = [360, 480, 960] as const;
const widths = (path: string) => CARD_WIDTHS.map((w) => `${path}-${w}.webp ${w}w`).join(", ");
export const cardSrcSet = (p: Product, sel: Selection) => widths(`/renders/card/${pictureId(p, sel)}`);
/** A piece shown alone may fill half a wide screen, so it has a larger file too. Not one for every letter: that adds up. */
export const leadSrcSet = (p: Product, sel: Selection) => cardSrcSet(p, sel) + (p.options.initial ? "" : `, /renders/card/${pictureId(p, sel)}-1440.webp 1440w`);
/** One bead of a material, 192 px square with the bead at half its width. */
export const beadSrc = (id: BeadId) => `/renders/bead/${id}.webp`;
/** These three stand large on the about page, so each also has a file twice as wide. */
export const LARGE_BEADS = ["yellow", "pearl", "lapis"] as const;
export const largeBeadSrcSet = (id: (typeof LARGE_BEADS)[number]) => `${beadSrc(id)} 192w, /renders/bead/${id}-384.webp 384w`;
export const setSrcSet = (slug: string) => widths(`/renders/set/${slug}`);
/** The stacks also have a large picture, for the wide screens of the home page only. */
export const bigSetSrcSet = (slug: string) => `${setSrcSet(slug)}, /renders/set/${slug}-1600.webp 1600w`;

/** Loose strands, all at one scale: 150 mm across a desktop, 81 mm across a phone. "crop" is a short piece for the menu. */
export const LOOSE_STRANDS = ["aurelia", "celeste-lapis", "marisol", "luna-moonstone", "noir-onyx"];
export const LINES = { desk: { w: 2880, h: 320, mm: 150, widths: [2880, 1440] }, phone: { w: 1170, h: 240, mm: 81, widths: [1170, 780] }, crop: { w: 480, h: 144, mm: 40, widths: [480] } } as const;
export type LineView = keyof typeof LINES;
export const lineSrcSet = (id: string, view: LineView) => LINES[view].widths.map((w) => `/renders/line/${id}-${view}-${w}.webp ${w}w`).join(", ");
/** A short piece with both ends in the picture, at the same 40 mm scale: one bracelet offered beside another, or lying in the bag. */
export const PIECE = { w: 960, h: 288, mm: 40, widths: [960, 480] } as const;
export const pieceBeads = (pitch: number) => Math.floor((PIECE.mm - 6.5) / pitch);
/** The empty part of that picture before the first bead, as a share of its width. */
export const pieceMargin = (p: Product) => { const pitch = p.strand.shape === "disc" ? DISC_MM : p.strand.size; return (1 - (pieceBeads(pitch) * pitch) / PIECE.mm) / 2; };
export const pieceSrcSet = (p: Product, sel: Selection) => PIECE.widths.map((w) => `/renders/line/${pictureId(p, sel)}-piece-${w}.webp ${w}w`).join(", ");
/** The bench of the about page, one strand finished and three still being strung. A phone has its own view, closer up. */
export const BENCH_STRANDS = ["aurelia", "marisol", "celeste-lapis", "noir-onyx"] as const;
export const BENCH = { desk: { w: 2880, h: 1240, mm: 104, widths: [2400, 1440] }, phone: { w: 1560, h: 1560, mm: 50, widths: [1170, 780] } } as const;
export type BenchView = keyof typeof BENCH;
export const benchSrcSet = (view: BenchView) => BENCH[view].widths.map((w) => `/renders/bench/${view}-${w}.webp ${w}w`).join(", ");
/** One strand for each material in the shop menu. */
export const MENU_LINES = { gold: "aurelia-yellow", silver: "aurelia-silver", pearl: "marisol-yellow", stone: "celeste-lapis-yellow" } as const;

// --- The enlarged strip: a piece's own beads at about ten times their size ------

export const MACRO = { desk: { w: 2400, h: 800, widths: [2400, 1440] }, phone: { w: 1170, h: 878, widths: [1170, 780] } } as const;
export type MacroView = keyof typeof MACRO;
/** Millimetres across the picture. The scale mark on the page is worked out from it. */
export const macroMm = (p: Product, view: MacroView) => (view === "phone" ? 21 : p.strand.size >= 5 ? 42 : 30);
/** A necklace strung like a bracelet shares its picture: the first design with the same beads. */
function twinOf(p: Product, finish?: string): Product {
  const same = (q: Product) => q.strand.size === p.strand.size && q.strand.pattern.join() === p.strand.pattern.join() && q.strand.shape === p.strand.shape && !q.strand.drop === !p.strand.drop
    && !q.options.initial === !p.options.initial && (!finish || !!q.options.finish?.includes(finish));
  return PRODUCTS.find(same) ?? p;
}
export const macroId = (p: Product, sel: Selection) => pictureId(twinOf(p, sel.finish), sel);
/** One width each for the letter piece, because 26 letters in two metals add up, and for the drops on a phone, whose soft shadow is heavy. */
export const macroWidths = (p: Product, view: MacroView) => MACRO[view].widths.slice(p.options.initial || (p.strand.drop && view === "phone") ? 1 : 0);
export const macroSrcSet = (p: Product, sel: Selection, view: MacroView) =>
  macroWidths(p, view).map((w) => `/renders/macro/${macroId(p, sel)}-${view}-${w}.webp ${w}w`).join(", ");
/** A straight run of n beads, turned so that a single metal bead lies in the middle. */
export function middled(beads: BeadId[], n: number): BeadId[] {
  const len = beads.length, accent = Math.max(0, beads.findIndex((b) => beads.filter((x) => x === b).length === 1));
  return beads.map((_, i) => beads[(((i - (n >> 1) + accent) % len) + len) % len]);
}
/** The strand for that picture: an odd number of beads, so one of them, or the letter, is exactly in the middle. */
export function macroPiece(ref: string, mm: number) {
  const piece = pieceOf([ref]), s = piece.strands[0], { product: p, sel } = parseRef(ref)!;
  if (piece.kind === "drops") return piece;
  s.n = Math.ceil((mm * 1.35) / s.pitch) | 1;
  s.letter = completeSelection(p, sel).initial;
  s.beads = middled(s.beads, s.n);
  return { ...piece, kind: "line" as const };
}

/** What the still renderer needs to lay a piece, or a pile of them, on the table. */
export function pieceOf(refs: string[]): { kind: "bracelets" | "necklaces" | "rings" | "hoops" | "drops"; strands: (StrandSpec & { n: number })[]; metal: BeadId } {
  const items = refs.map((r) => parseRef(r)!), { product: p, sel } = items[0];
  const kind = p.category !== "earrings" ? p.category : p.strand.drop ? "drops" : "hoops";
  // Inside lengths in inches: a bracelet in its own size, Classic unless the ref names another, the usual necklace, a US 7 ring, a 1 in hoop.
  const inside = (s: Selection) => (kind === "bracelets" ? SIZE_CHART.find((z) => z.id === s.size)!.inside : { necklaces: 17, rings: 2.14, hoops: 3.1, drops: 1 }[kind]);
  return { kind, metal: metalOf(sel), strands: items.map((i) => ({ ...strandOf(i.product, i.sel), n: beadCount(i.product, inside(i.sel)) })) };
}

/** The live stage's still versions. The home page also has one at 5 in, where its opening move begins. */
export type StagePicture = { id: string; /** Only the smaller width exists: one picture per letter adds up. */ small?: boolean };
export const stagePicture = (p: Product, sel: Selection): StagePicture => ({ id: pictureId(p, sel), small: !!p.options.initial });
const STAGE_WIDTHS = { phone: [780, 1170], desk: [1440, 2400] } as const;
export const stageSrcSet = ({ id, small }: StagePicture, view: "phone" | "desk") =>
  STAGE_WIDTHS[view].slice(0, small ? 1 : 2).map((w) => `/renders/stage/${id}-${view}-${w}.webp ${w}w`).join(", ");
export const HOME_STRANDS = ["aurelia", "marisol", "solenne"];
