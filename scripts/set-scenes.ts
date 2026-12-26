import type { Piece } from "./still-scene";
import { itemsOf } from "../lib/bundles";
import { pieceOf } from "../lib/renders";

// Gift sets whose pieces cannot simply be piled up: how they lie side by side, in millimetres.
interface SetScene { /** Width of the picture. */ mm: number; /** Height of its middle above the bench. */ y: number; parts: { /** Which pieces of the set. */ of: number[]; x: number; z: number }[] }

const SCENES: Record<string, SetScene> = {
  // The same bracelet in two sizes, at one scale, the smaller one behind.
  "two-of-us": { mm: 128, y: 1, parts: [{ of: [0], x: -28, z: 15 }, { of: [1], x: 30, z: -13 }] },
  // The earrings stand behind the bracelet, so its letter stays in front.
  "her-letter": { mm: 106, y: 9, parts: [{ of: [0], x: -7, z: 15 }, { of: [1], x: 11, z: -25 }] },
};

/** A set as it is drawn: piled up like a stack, unless it has a scene of its own. */
export function setPiece(slug: string, refs: string[]): Piece {
  const scene = SCENES[slug], names = itemsOf(refs).map((i) => i.ref);
  if (!scene) return pieceOf(names);
  const parts = scene.parts.map((p) => ({ x: p.x, z: p.z, piece: pieceOf(p.of.map((i) => names[i])) as Piece }));
  return { kind: "bracelets", metal: parts[0].piece.metal, strands: parts.flatMap((p) => p.piece.strands), group: { mm: scene.mm, y: scene.y, parts } };
}
