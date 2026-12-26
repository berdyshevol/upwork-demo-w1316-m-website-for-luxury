/** What each bead is made of and how it looks. Products describe a strand as a
 *  repeating pattern of these ids; the renderer in components/mandrel draws from the same data. */
export type Family = "gold" | "silver" | "pearl" | "stone" | "clay";
export type ColourId = "gold" | "rose" | "silver" | "cream" | "pink" | "blue" | "green" | "black" | "brown" | "red" | "grey";

export interface Bead {
  /** The short name, as in the bead tray. */
  name: string;
  /** The real material. */
  label: string;
  family: Family;
  colour: ColourId;
  /** Natural variation from bead to bead. */
  shades: string[];
  surface: "metal" | "pearl" | "gloss" | "matte";
}

/** In the order of the bead tray: metals, then pearl and stone. */
export const BEADS = {
  yellow: { name: "Gold", label: "14k gold-filled", family: "gold", colour: "gold", surface: "metal", shades: ["#C9A25E", "#D2AF6E"] },
  rose: { name: "Rose gold", label: "14k rose gold-filled", family: "gold", colour: "rose", surface: "metal", shades: ["#C98F76", "#D49D85"] },
  silver: { name: "Silver", label: "sterling silver", family: "silver", colour: "silver", surface: "metal", shades: ["#B4B7BA", "#C2C5C8"] },
  pearl: { name: "Pearl", label: "freshwater pearl", family: "pearl", colour: "cream", surface: "pearl", shades: ["#F0E9DC", "#E8DFD0", "#F3EEE4"] },
  "grey-pearl": { name: "Grey pearl", label: "grey freshwater pearl", family: "pearl", colour: "grey", surface: "pearl", shades: ["#A9AAB0", "#9A9CA4", "#B5B5BA"] },
  moonstone: { name: "Moonstone", label: "moonstone", family: "stone", colour: "cream", surface: "pearl", shades: ["#DDE3EB", "#D0D9E5", "#E9EDF2"] },
  "rose-quartz": { name: "Rose quartz", label: "rose quartz", family: "stone", colour: "pink", surface: "gloss", shades: ["#E9C9C3", "#E3BDB6", "#EED3CD"] },
  aventurine: { name: "Aventurine", label: "green aventurine", family: "stone", colour: "green", surface: "gloss", shades: ["#6F8F72", "#7E9E80", "#648467"] },
  lapis: { name: "Lapis", label: "lapis lazuli", family: "stone", colour: "blue", surface: "gloss", shades: ["#22346B", "#2B4280", "#1D2D5E"] },
  garnet: { name: "Garnet", label: "garnet", family: "stone", colour: "red", surface: "gloss", shades: ["#5E1622", "#701C2A", "#4C111B"] },
  "tigers-eye": { name: "Tiger's eye", label: "tiger's eye", family: "stone", colour: "brown", surface: "gloss", shades: ["#8A5A2B", "#B07A3E", "#6B4521"] },
  onyx: { name: "Onyx", label: "onyx", family: "stone", colour: "black", surface: "matte", shades: ["#2B2622", "#322C27", "#1F1B18"] },
  clay: { name: "Clay", label: "clay heishi", family: "clay", colour: "cream", surface: "matte", shades: ["#EADFCB", "#E1D4BC", "#F0E7D7"] },
} satisfies Record<string, Bead>;

export type BeadId = keyof typeof BEADS;
export const BEAD_IDS = Object.keys(BEADS) as BeadId[];
export const isMetal = (id: BeadId) => BEADS[id].surface === "metal";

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
