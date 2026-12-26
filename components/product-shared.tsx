import Link from "next/link";
import { descriptionOf, formatPrice, materialOf, type Product, type Selection } from "@/lib/catalog";
import { POLICY } from "@/lib/site";

export function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
        {title}
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden className="transition-transform duration-150 group-open:rotate-45"><path d="M6 0v12M0 6h12" stroke="currentColor" /></svg>
      </summary>
      <div className="max-w-prose pb-5 text-soft">{children}</div>
    </details>
  );
}

/** The words under every product, whatever kind it is. */
export function ProductWords({ p, sel }: { p: Product; sel: Selection }) {
  return (
    <>
      <p data-testid="product-description" className="max-w-prose text-lg">{descriptionOf(p, sel)}</p>
      <div className="mt-8 divide-y divide-line border-y border-line">
        <Fold title="Shipping and returns">
          Leaves the studio in {POLICY.dispatch}. Standard shipping is {formatPrice(POLICY.shipping[0].price)}, free from {formatPrice(POLICY.freeShippingFrom)}. Returns within {POLICY.returnDays} days, unworn. <Link href="/shipping" className="link">Details</Link>
        </Fold>
        <Fold title="Materials and care">
          {materialOf(p, sel)}, {p.strand.size}mm {p.strand.shape === "disc" ? "discs" : "beads"}. Put it on after perfume and cream, wipe it with a soft dry cloth, and store it flat in its pouch. <Link href="/care" className="link">How to care for each material</Link>
        </Fold>
        <Fold title="About the pictures">
          Every picture is drawn to scale by our own renderer from the bead size, material and pattern of the piece. Real stones and pearls vary from bead to bead.
        </Fold>
      </div>
    </>
  );
}
