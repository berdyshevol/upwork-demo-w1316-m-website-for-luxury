import type { BeadId } from "@/lib/beads";

/** How the renderer lights a bead. Colours are linear light, not screen colours. */
export const METAL = 0, PEARL = 1, STONE = 2, MATTE = 3, TIGER = 4, MOON = 5, LAPIS = 6;
export type Rgb = readonly [number, number, number];
export interface Material { kind: number; shades: Rgb[] }

const hex = (s: string) => [1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as Rgb;
const m = (kind: number, ...shades: string[]): Material => ({ kind, shades: shades.map(hex) });

/** One material per bead id. A bead added to lib/beads.ts without a material here does not compile. */
export const LOOKS: Record<BeadId, Material> = {
  yellow: { kind: METAL, shades: [[1, 0.7, 0.345], [1, 0.72, 0.375]] },
  rose: { kind: METAL, shades: [[0.98, 0.605, 0.47], [0.98, 0.625, 0.495]] },
  silver: { kind: METAL, shades: [[0.93, 0.925, 0.91], [0.9, 0.9, 0.89]] },
  pearl: m(PEARL, "#F5ECDB", "#EFE4D1", "#F7F1E5"),
  "grey-pearl": m(PEARL, "#979694", "#878786", "#A7A5A1"),
  moonstone: m(MOON, "#C9D0D6", "#BFC8D1", "#D3D8DB"),
  onyx: m(MATTE, "#262322", "#2C2927", "#1D1B1A"),
  clay: m(MATTE, "#E6D9C3", "#DCCDB3", "#EDE3D1"),
  "rose-quartz": m(STONE, "#E4BEB7", "#DDB3AB", "#E9CAC4"),
  aventurine: m(STONE, "#7C9580", "#8AA18C", "#6E8873"),
  garnet: m(STONE, "#4E0D1A", "#5C1220", "#3C0912"),
  lapis: m(LAPIS, "#1E2F66", "#273A78", "#172552"),
  "tigers-eye": m(TIGER, "#96602C", "#A87238", "#7C4C20"),
};
