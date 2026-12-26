/** What each bead is made of and how it looks. Products describe a strand as a
 *  repeating pattern of these ids; the renderer in components/mandrel draws from the same data. */
export type Family = "gold" | "silver" | "pearl" | "stone" | "clay";
export type ColourId = "gold" | "rose" | "silver" | "cream" | "pink" | "blue" | "green" | "black" | "brown" | "red" | "grey";

export interface Bead {
  label: string;
  family: Family;
  colour: ColourId;
  /** Natural variation from bead to bead. */
  shades: string[];
  surface: "metal" | "pearl" | "gloss" | "matte";
}

export const BEADS = {
  yellow: { label: "14k gold-filled", family: "gold", colour: "gold", surface: "metal", shades: ["#C9A25E", "#D2AF6E"] },
  rose: { label: "14k rose gold-filled", family: "gold", colour: "rose", surface: "metal", shades: ["#C98F76", "#D49D85"] },
  silver: { label: "sterling silver", family: "silver", colour: "silver", surface: "metal", shades: ["#B4B7BA", "#C2C5C8"] },
  pearl: { label: "freshwater pearl", family: "pearl", colour: "cream", surface: "pearl", shades: ["#F0E9DC", "#E8DFD0", "#F3EEE4"] },
  "grey-pearl": { label: "grey freshwater pearl", family: "pearl", colour: "grey", surface: "pearl", shades: ["#A9AAB0", "#9A9CA4", "#B5B5BA"] },
  onyx: { label: "onyx", family: "stone", colour: "black", surface: "matte", shades: ["#2B2622", "#322C27", "#1F1B18"] },
  "rose-quartz": { label: "rose quartz", family: "stone", colour: "pink", surface: "gloss", shades: ["#E9C9C3", "#E3BDB6", "#EED3CD"] },
  "tigers-eye": { label: "tiger's eye", family: "stone", colour: "brown", surface: "gloss", shades: ["#8A5A2B", "#B07A3E", "#6B4521"] },
  lapis: { label: "lapis lazuli", family: "stone", colour: "blue", surface: "gloss", shades: ["#22346B", "#2B4280", "#1D2D5E"] },
  aventurine: { label: "green aventurine", family: "stone", colour: "green", surface: "gloss", shades: ["#6F8F72", "#7E9E80", "#648467"] },
  moonstone: { label: "moonstone", family: "stone", colour: "cream", surface: "pearl", shades: ["#DDE3EB", "#D0D9E5", "#E9EDF2"] },
  garnet: { label: "garnet", family: "stone", colour: "red", surface: "gloss", shades: ["#5E1622", "#701C2A", "#4C111B"] },
  clay: { label: "clay heishi", family: "clay", colour: "cream", surface: "matte", shades: ["#EADFCB", "#E1D4BC", "#F0E7D7"] },
} satisfies Record<string, Bead>;

export type BeadId = keyof typeof BEADS;

export const COLOURS: Record<ColourId, { label: string; hex: string }> = {
  gold: { label: "Gold", hex: "#C9A25E" },
  rose: { label: "Rose gold", hex: "#C98F76" },
  silver: { label: "Silver", hex: "#B4B7BA" },
  cream: { label: "Cream and white", hex: "#F0E9DC" },
  pink: { label: "Blush", hex: "#E9C9C3" },
  red: { label: "Red", hex: "#701C2A" },
  blue: { label: "Blue", hex: "#22346B" },
  green: { label: "Green", hex: "#6F8F72" },
  brown: { label: "Brown", hex: "#8A5A2B" },
  black: { label: "Black", hex: "#2B2622" },
  grey: { label: "Grey", hex: "#A9AAB0" },
};

export const FAMILIES: Record<Family, string> = {
  gold: "Gold-filled",
  silver: "Sterling silver",
  pearl: "Pearl",
  stone: "Natural stone",
  clay: "Clay",
};
