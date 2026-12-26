import Link from "next/link";
import { careFor } from "@/lib/care";
import { descriptionOf, formatPrice, type Product, type Selection } from "@/lib/catalog";
import { POLICY } from "@/lib/site";
import { BeadPicture } from "./bead-tray";

/** The words under every product: what it is, then one open row for each material in it. */
export function ProductWords({ p, sel, ok }: { p: Product; sel: Selection; /** This choice can be bought. If not, nothing is said about when it leaves. */ ok: boolean }) {
  const standard = POLICY.shipping[0];
  return (
    <section aria-label="Description and care" className="mx-auto grid max-w-shop gap-y-10 px-gutter pt-12 lg:grid-cols-12 lg:gap-x-10 lg:pt-20 xl:gap-x-14">
      <p data-testid="product-description" className="text-pretty text-xl leading-normal lg:col-span-5 lg:text-2xl lg:leading-[1.42]">{descriptionOf(p, sel)}</p>
      <dl data-testid="care" className="space-y-7 lg:col-span-6 lg:col-start-7">
        {careFor(p, sel).map((c) => (
          <Row key={c.title} title={c.title} picture={c.id === "cord" ? <Cord /> : <BeadPicture id={c.id} className="[--b:34px]" />}>{c.text}</Row>
        ))}
        <Row title="Shipping and returns">
          {ok && <>Leaves the studio in {POLICY.dispatch}. </>}{standard.label} shipping is {formatPrice(standard.price)}, free from {formatPrice(POLICY.freeShippingFrom)}. Returns within {POLICY.returnDays} days, unworn.
          <span className="mt-1 flex flex-wrap gap-x-6"><Link href="/shipping" className="link inline-flex min-h-11 items-center text-ink">Shipping and returns</Link><Link href="/care" className="link inline-flex min-h-11 items-center text-ink">Materials and care</Link></span>
        </Row>
      </dl>
    </section>
  );
}

function Row({ title, picture, children }: { title: string; picture?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[34px_minmax(0,1fr)] gap-x-4 sm:grid-cols-[34px_minmax(0,2fr)_minmax(0,3fr)] sm:gap-x-5">
      <span className="-mt-1">{picture}</span>
      <dt>{title}</dt>
      <dd className="col-start-2 text-pretty text-soft sm:col-start-3">{children}</dd>
    </div>
  );
}

/** A loose end of cord, in the size of a bead. */
const Cord = () => <svg viewBox="0 0 34 34" width="34" height="34" aria-hidden fill="none" stroke="#8C8779" strokeWidth="1.6" strokeLinecap="round"><path d="M3 23c7 4 12-1 11-7s-8-5-7 1 13 9 24-2" /></svg>;
