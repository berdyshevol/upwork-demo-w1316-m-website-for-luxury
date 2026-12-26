/** One place to rename the shop. "Elevé" is a placeholder brand for this demo. */
export const BRAND = "Elevé";

/** The studio's working days before a parcel leaves, and each method's days on the road. Every
 *  delivery time on the site is worked out from these numbers. */
const DISPATCH = [3, 5] as const;
const days = (from: number, to: number) => `${from} to ${to} business days`;
const method = <Id extends string>(id: Id, label: string, [from, to]: readonly [number, number], price: number) => ({
  id, label, price,
  /** On the road only. */
  detail: `${days(from, to)} after dispatch`,
  /** From the order to the door. */
  total: days(DISPATCH[0] + from, DISPATCH[1] + to),
});

/** Shipping, returns and packing facts. Every page reads them from here, so the
 *  banner, product page, bag and help pages can never contradict each other. */
export const POLICY = {
  freeShippingFrom: 150,
  dispatch: days(...DISPATCH),
  returnDays: 30,
  noteMax: 200,
  shipping: [method("standard", "Standard", [4, 6], 8), method("express", "Express", [1, 2], 22)],
} as const;

/** The two facts worth knowing before buying, in one line. */
export const SHIPPING_LINE = `Free standard shipping from $${POLICY.freeShippingFrom}, returns within ${POLICY.returnDays} days`;

export type ShippingId = (typeof POLICY.shipping)[number]["id"];

/** Standard delivery is free from the threshold; express is always charged. */
export function shippingCost(id: ShippingId, subtotal: number): number {
  const method = POLICY.shipping.find((m) => m.id === id) ?? POLICY.shipping[0];
  return method.id === "standard" && subtotal >= POLICY.freeShippingFrom ? 0 : method.price;
}
