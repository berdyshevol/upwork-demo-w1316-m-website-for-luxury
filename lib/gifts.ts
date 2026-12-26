/** Gift guide: who it is for, and which pieces to show. */
export const RECIPIENTS = [
  { id: "mother", title: "For your mother", line: "Pearl first, and something she can wear every day.", picks: ["marisol", "marisol-choker", "aurelia", "perla-drops"] },
  { id: "partner", title: "For your partner", line: "A little more presence, for evenings out.", picks: ["solenne", "grenat", "aurelia-necklace", "noir-onyx"] },
  { id: "friend", title: "For a best friend", line: "Her letter, or the colour she always wears.", picks: ["cordelia-initial", "rose-quartz", "celeste-lapis", "duet"] },
  { id: "bridesmaids", title: "For bridesmaids", line: "Soft tones that suit every dress in the line.", picks: ["rose-quartz", "luna-moonstone", "verde-jade", "aurelia-hoops"] },
];
/** Priced and sized for somebody else, whatever wrist the buyer has saved. */
export const BUDGETS = [
  { href: "/shop?for=gift&price=under-50", label: "Under $50" },
  { href: "/shop?for=gift&price=50-75", label: "$50 to $75" },
  { href: "/shop?for=gift&price=75-100", label: "$75 to $100" },
  { href: "/shop?for=gift&price=over-100", label: "$100 and over" },
];
