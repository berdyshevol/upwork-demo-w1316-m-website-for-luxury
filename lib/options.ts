/** Every kind of choice a product can offer. A new jewelry type needs only a new
 *  entry here; pages, prices, cart and links all work from this table. */
export interface OptionValue {
  id: string;
  label: string;
  hint?: string;
}
export interface OptionType {
  label: string;
  values: OptionValue[];
  /** Preselected when the product offers it; otherwise the first value it lists. */
  preferred?: string;
}

export const OPTIONS = {
  finish: {
    label: "Metal",
    values: [
      { id: "yellow", label: "Yellow gold-filled" },
      { id: "rose", label: "Rose gold-filled" },
      { id: "silver", label: "Sterling silver" },
    ],
  },
  initial: {
    label: "Letter",
    values: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((l) => ({ id: l, label: l })),
  },
  size: {
    label: "Size",
    preferred: "classic",
    values: [
      { id: "petite", label: "Petite", hint: "wrist 5 to 5.5 in" },
      { id: "classic", label: "Classic", hint: "wrist 5.5 to 6 in" },
      { id: "generous", label: "Generous", hint: "wrist 6 to 6.5 in" },
      { id: "extended", label: "Extended", hint: "wrist 6.5 to 7 in" },
    ],
  },
  length: {
    label: "Length",
    preferred: "17in",
    values: [
      { id: "15in", label: "15 in", hint: "close to the neck" },
      { id: "17in", label: "17 in", hint: "at the collarbone" },
      { id: "19in", label: "19 in", hint: "below the collarbone" },
    ],
  },
  ring: {
    label: "Ring size",
    preferred: "us7",
    values: ["5", "6", "7", "8", "9"].map((n) => ({ id: `us${n}`, label: `US ${n}` })),
  },
} satisfies Record<string, OptionType>;

export type OptionId = keyof typeof OPTIONS;
/** Display order on every page. */
export const OPTION_ORDER = Object.keys(OPTIONS) as OptionId[];

/** Bracelet sizes: the inside length, and the largest wrist it suits. */
export const SIZE_CHART = [
  { id: "petite", label: "Petite", inside: 6, wristFrom: 5, wristTo: 5.5 },
  { id: "classic", label: "Classic", inside: 6.5, wristFrom: 5.5, wristTo: 6 },
  { id: "generous", label: "Generous", inside: 7, wristFrom: 6, wristTo: 6.5 },
  { id: "extended", label: "Extended", inside: 7.5, wristFrom: 6.5, wristTo: 7 },
] as const;

/** A stretch bracelet should be about half an inch longer than the wrist. "Close" uses
 *  a quarter inch, "easy" three quarters. Null when the wrist is outside the size run. */
export function sizeForWrist(wrist: number, fit: "close" | "regular" | "easy" = "regular"): (typeof SIZE_CHART)[number] | null {
  const need = wrist + { close: 0.25, regular: 0.5, easy: 0.75 }[fit];
  return SIZE_CHART.find((s) => s.inside >= need - 0.001) ?? null;
}
