import { materialOf, parseRef } from "./catalog";
import { itemsOf } from "./bundles";
import { BRAND } from "./site";

export interface StylingNote {
  prompt: string;
  text: string;
}

export const OCCASIONS = [
  { label: "Summer wedding", value: "a summer wedding" },
  { label: "Evening out", value: "an evening out" },
  { label: "Office days", value: "the office" },
  { label: "Beach weekend", value: "a beach weekend" },
  { label: "Everyday", value: "everyday wear" },
];

export const SYSTEM_PROMPT =
  `You are the in-house stylist for ${BRAND}, a luxury atelier of stackable beaded bracelets. Write warm, editorial, specific styling notes. No markdown, no lists, no emojis. Never make claims about durability, water resistance or certification.`;

export function cleanOccasion(raw: string): string {
  const s = raw.replace(/\s+/g, " ").trim().slice(0, 80);
  return s || "everyday wear";
}

export function buildPrompt(slugs: string[], occasion: string): string {
  const pieces = itemsOf(slugs).map((i) => `${i.product.name} (${materialOf(i.product, i.sel)})`);
  const list = pieces.length ? pieces.join("; ") : "no bracelets yet — suggest a starting trio from gold-filled, pearl and one stone";
  return `Bracelet stack, wrist order top to bottom: ${list}. Occasion or vibe: ${cleanOccasion(occasion)}. In 3-4 sentences (under 110 words), tell the wearer how to wear this stack for the occasion: which wrist, what to pair it with (neckline, fabric, watch or rings), and one finishing tip. Mention the bracelets by name.`;
}

const SEEDED: { match: RegExp; lead: (o: string) => string; close: string }[] = [
  {
    match: /wedding|ceremony|bride|garden|party/i,
    lead: (o) => `For ${o}, let the stack do the quiet work.`,
    close:
      "Wear it on the wrist that holds your glass so it catches the light in every toast, keep rings to a single fine band, and let a bare neckline or a slim chain finish the look.",
  },
  {
    match: /evening|night|dinner|date|cocktail|gala/i,
    lead: (o) => `For ${o}, think candlelight on polished stone.`,
    close:
      "Push the stack slightly up the forearm beneath a fitted black sleeve or a silk slip, skip the watch tonight, and choose one sculptural earring instead of a necklace.",
  },
  {
    match: /office|work|meeting|interview|desk/i,
    lead: (o) => `For ${o}, this stack reads as polished rather than precious.`,
    close:
      "Wear it on your non-writing wrist beside a slim leather-strap watch, against a crisp cotton or fine-gauge knit cuff, and keep the rest of your jewellery to small gold studs.",
  },
  {
    match: /beach|summer|holiday|vacation|resort|pool/i,
    lead: (o) => `For ${o}, the stack should feel sun-warmed and effortless.`,
    close:
      "Pair it with white linen, a tan and nothing else on the wrist. Slip it off before you swim, and back on for supper.",
  },
];

const DEFAULT_CLOSE =
  "Wear it on your less-busy wrist so the beads can move, let a fine chain or a simple watch sit beside it, and add or remove one piece to shift the stack from day to evening.";

/** Seeded, read-only fallback copy. Always returns elegant non-empty text. */
export function seededNote(slugs: string[], occasionRaw: string): StylingNote {
  const occasion = cleanOccasion(occasionRaw);
  const names = slugs.map((s) => parseRef(s)?.product.name).filter(Boolean) as string[];
  const unique = Array.from(new Set(names));
  const tpl = SEEDED.find((t) => t.match.test(occasion));
  const lead = tpl ? tpl.lead(occasion) : `For ${occasion}, this is a stack built to be lived in.`;
  let middle: string;
  if (unique.length === 0) {
    middle =
      "Begin with Aurelia as your anchor, add Marisol for softness, and finish with one stone, Celeste Lapis for colour or Noir Onyx for edge, so the trio feels collected rather than matched.";
  } else if (unique.length === 1) {
    middle = `${unique[0]} is lovely on its own, but it truly comes alive with a second texture beside it. Try a strand of Aurelia gold to frame it.`;
  } else {
    const last = unique[unique.length - 1];
    const rest = unique.slice(0, -1).join(", ");
    middle = `${rest} and ${last} balance one another: keep the finest strand closest to the hand and the boldest beads highest on the wrist, so the stack tapers like it was always meant to be together.`;
  }
  const text = `${lead} ${middle} ${tpl ? tpl.close : DEFAULT_CLOSE}`;
  return { prompt: buildPrompt(slugs, occasion), text };
}

export function mockNote(slugs: string[], occasionRaw: string): string {
  const occasion = cleanOccasion(occasionRaw);
  const names = slugs.map((s) => parseRef(s)?.product.name).filter(Boolean).join(", ") || "your first piece";
  return `Styled for ${occasion}: lead with ${names}, worn on the left wrist with a bare, sun-kissed neckline. Keep metals warm and let one fine gold ring echo the stack. Finish with a light linen sleeve that stops just above the beads.`;
}
