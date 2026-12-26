import { BEADS, type BeadId } from "./beads";
import { metalOf, type Product, type Selection } from "./catalog";

// The one place for care advice. /care prints it in full; a product page prints the lines for its own materials.
const GOLD = {
  is: "A layer of 14k gold bonded with heat and pressure to a base metal core.",
  not: "The layer is far thicker than ordinary plating, but it is not solid gold.",
  keep: "Wipe it with a soft, dry cloth, and keep it away from chlorine and polishing dips.",
};
const SILVER = {
  is: "An alloy of 92.5 percent silver.",
  ages: "It darkens in air, and regular wear slows that down.",
  keep: "A silver polishing cloth brings the brightness back; use it on the metal, not on pearls or stones.",
};
const PEARL = {
  is: "Soft and organic.",
  wear: "Put pearls on last, after perfume and cream, and wipe them after wearing.",
  keep: "Keep them out of water and away from jewelry cleaners.",
};
const STONE = {
  is: "No two beads match exactly.",
  dry: "Lapis and clay are the most delicate: keep both dry.",
  keep: "Store harder stones such as quartz and garnet apart from pearls, which they can scratch.",
};
const CORD = {
  wear: "Roll a bracelet on over your hand rather than pulling it wide.",
  rest: "Take it off to swim, shower and sleep, and the cord will last longer.",
};
const all = (part: Record<string, string>) => Object.values(part).join(" ");

/** The sections of /care. */
export const CARE_GUIDE = [
  { title: "Gold-filled", text: all(GOLD) },
  { title: "Sterling silver", text: all(SILVER) },
  { title: "Pearl", text: all(PEARL) },
  { title: "Natural stone and clay", text: all(STONE) },
  { title: "The stretch cord", text: all(CORD) },
];

/** The two lines the about page borrows, so it can never say something else than /care. */
export const IN_SHORT = {
  gold: `${GOLD.is} ${GOLD.not}`,
  natural: `Freshwater pearls are near round, never perfectly round, and stones vary too: ${STONE.is[0].toLowerCase()}${STONE.is.slice(1)}`,
};

const gold = `${GOLD.is} ${GOLD.keep}`, pearl = `${PEARL.wear} ${PEARL.keep}`, delicate = `${STONE.is} ${STONE.dry}`, hard = `${STONE.is} ${STONE.keep}`;
/** One or two sentences per material. A bead added to lib/beads.ts without care advice does not compile. */
export const CARE: Record<BeadId, string> = {
  yellow: gold,
  rose: gold,
  silver: `${SILVER.ages} ${SILVER.keep}`,
  pearl,
  "grey-pearl": pearl,
  moonstone: hard,
  "rose-quartz": hard,
  aventurine: hard,
  lapis: delicate,
  garnet: hard,
  "tigers-eye": hard,
  onyx: hard,
  clay: delicate,
};

export interface CareLine { id: BeadId | "cord"; title: string; text: string }
/** What a piece is made of, bead by bead and then the cord. */
export function careFor(p: Product, sel: Selection): CareLine[] {
  const metal = metalOf(sel), ids = p.strand.pattern.map((b) => (b === "metal" ? metal : (b as BeadId)));
  const size = p.strand.shape === "disc" ? `${p.strand.size} mm discs` : `${p.strand.size} mm`;
  const lines: CareLine[] = [...new Set(ids)].map((id) => ({ id, title: `${first(BEADS[id].label)}, ${size}`, text: CARE[id] }));
  if (p.strand.drop) lines.push({ id: metal, title: `${first(BEADS[metal].label)}, beads and hooks`, text: CARE[metal] });
  if (p.category === "bracelets") lines.push({ id: "cord", title: "Stretch cord", text: all(CORD) });
  if (p.category === "rings") lines.push({ id: "cord", title: "Stretch cord", text: CORD.rest });
  return lines;
}
const first = (s: string) => s[0].toUpperCase() + s.slice(1);
