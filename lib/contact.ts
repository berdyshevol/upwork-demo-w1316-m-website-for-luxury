import { formatPrice } from "./catalog";
import { SIZE_CHART } from "./options";
import { POLICY } from "./site";

/** What people write about, and the short answer the shop can already give. Every number comes from the
 *  size table and the shop's own terms. */
const [first, last] = [SIZE_CHART[0], SIZE_CHART[SIZE_CHART.length - 1]];
export const TOPICS = [
  { id: "size", label: "A size", answer: `Bracelets fit wrists from ${first.wristFrom} to ${last.wristTo} in. Under or over that, write down the measurement.`, href: "/size-guide", link: "How to measure a wrist" },
  { id: "gift", label: "A gift", answer: `Gifts are wrapped, with no prices on the slip and a card of up to ${POLICY.noteMax} characters in your own words.`, href: "/gifts", link: "Write the card" },
  { id: "order", label: "An order", answer: `Orders leave in ${POLICY.dispatch}. Unworn pieces can come back within ${POLICY.returnDays} days. Standard shipping is free from ${formatPrice(POLICY.freeShippingFrom)}.`, href: "/shipping", link: "Shipping and returns" },
  { id: "several", label: "Several of one piece", answer: "Say which piece, how many, and when you need them. The owner answers with what is possible.", href: "/shop", link: "All jewelry" },
  { id: "else", label: "Something else", answer: "Most answers are on one page.", href: "/faq", link: "Questions" },
] as const;
export type TopicId = (typeof TOPICS)[number]["id"];
export const cleanTopic = (raw: unknown): TopicId | null => TOPICS.find((t) => t.id === raw)?.id ?? null;
/** Good enough to catch a slip; only a reply proves an address. */
export const looksLikeEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
