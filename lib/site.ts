/** One place to rename the shop. "Elevé" is a placeholder brand for this demo. */
export const BRAND = "Elevé";

/** Shipping, returns and packing facts. Every page reads them from here, so the
 *  banner, product page, cart and help pages can never contradict each other. */
export const POLICY = {
  freeShippingFrom: 150,
  dispatch: "3 to 5 business days",
  returnDays: 30,
  noteMax: 200,
  shipping: [
    { id: "standard", label: "Standard", detail: "4 to 6 business days after dispatch", price: 8 },
    { id: "express", label: "Express", detail: "1 to 2 business days after dispatch", price: 22 },
  ],
} as const;

/** The two facts worth knowing before buying, in one line. */
export const SHIPPING_LINE = `Free standard shipping from $${POLICY.freeShippingFrom}, returns within ${POLICY.returnDays} days`;

export type ShippingId = (typeof POLICY.shipping)[number]["id"];

/** Standard delivery is free from the threshold; express is always charged. */
export function shippingCost(id: ShippingId, subtotal: number): number {
  const method = POLICY.shipping.find((m) => m.id === id) ?? POLICY.shipping[0];
  return method.id === "standard" && subtotal >= POLICY.freeShippingFrom ? 0 : method.price;
}
