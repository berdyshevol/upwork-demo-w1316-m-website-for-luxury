import type { BeadId } from "./beads";
import { completeSelection, metalOf, parseRef, type Product, type Selection } from "./catalog";
import { strandOf, type StrandSpec } from "./strand";
import { beadCount } from "./wrist";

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
export const detailSrc = (p: Product, sel: Selection) => `/renders/detail/${pictureId(p, sel)}.webp`;
export const setSrcSet = (slug: string) => widths(`/renders/set/${slug}`);
/** The stacks also have a large picture, for the wide screens of the home page only. */
export const bigSetSrcSet = (slug: string) => `${setSrcSet(slug)}, /renders/set/${slug}-1600.webp 1600w`;

/** Loose strands, all at one scale: 150 mm across a desktop, 81 mm across a phone. "crop" is a short piece for the menu. */
export const LOOSE_STRANDS = ["aurelia", "celeste-lapis", "marisol", "luna-moonstone", "noir-onyx"];
export const LINES = { desk: { w: 2880, h: 320, mm: 150, widths: [2880, 1440] }, phone: { w: 1170, h: 240, mm: 81, widths: [1170, 780] }, crop: { w: 480, h: 144, mm: 40, widths: [480] } } as const;
export type LineView = keyof typeof LINES;
export const lineSrcSet = (id: string, view: LineView) => LINES[view].widths.map((w) => `/renders/line/${id}-${view}-${w}.webp ${w}w`).join(", ");
/** One strand for each material in the shop menu. */
export const MENU_LINES = { gold: "aurelia-yellow", silver: "aurelia-silver", pearl: "marisol-yellow", stone: "celeste-lapis-yellow" } as const;

/** What the still renderer needs to lay a piece, or a pile of them, on the table. */
export function pieceOf(refs: string[]): { kind: "bracelets" | "necklaces" | "rings" | "hoops" | "drops"; strands: (StrandSpec & { n: number })[]; metal: BeadId } {
  const items = refs.map((r) => parseRef(r)!), { product: p, sel } = items[0];
  const kind = p.category !== "earrings" ? p.category : p.strand.drop ? "drops" : "hoops";
  // Inside lengths in inches: a Classic bracelet, the chosen necklace, a US 7 ring, a 1 in hoop.
  const inside = { bracelets: 6.5, necklaces: 17, rings: 2.14, hoops: 3.1, drops: 1 }[kind];
  return { kind, metal: metalOf(sel), strands: items.map((i) => ({ ...strandOf(i.product, i.sel), n: beadCount(i.product, inside) })) };
}

/** The live stage's still versions. The home page also has one at 5 in, where its opening move begins. */
export type StagePicture = { id: string; /** Only the smaller width exists: one picture per letter adds up. */ small?: boolean };
export const stagePicture = (p: Product, sel: Selection): StagePicture => ({ id: pictureId(p, sel), small: !!p.options.initial });
const STAGE_WIDTHS = { phone: [780, 1170], desk: [1440, 2400] } as const;
export const stageSrcSet = ({ id, small }: StagePicture, view: "phone" | "desk") =>
  STAGE_WIDTHS[view].slice(0, small ? 1 : 2).map((w) => `/renders/stage/${id}-${view}-${w}.webp ${w}w`).join(", ");
export const HOME_STRANDS = ["aurelia", "marisol", "solenne"];
