import type { Metadata } from "next";
import Link from "next/link";
import { BEAD_RANGE, getProduct, productHref } from "@/lib/catalog";
import { IN_SHORT } from "@/lib/care";
import { beadSrc, BENCH, BENCH_STRANDS, benchSrcSet, largeBeadSrcSet } from "@/lib/renders";
import { BRAND } from "@/lib/site";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "About", description: "Beaded bracelets made to be combined, and what they are made of." };

const FACTS = [
  { bead: "yellow", title: "Gold-filled, and we say so", text: IN_SHORT.gold },
  { bead: "pearl", title: "No two pearls match", text: `${IN_SHORT.natural} We leave that in.` },
  { bead: "lapis", title: "Every bead has a size", text: `From ${BEAD_RANGE.min} to ${BEAD_RANGE.max} mm, printed beside each name, so you can judge how strands will sit together before you buy.` },
] as const;

const OWNER = [
  ["The website and its code", "Yours"],
  ["Products, prices and pictures", "Yours, in the site's own files"],
  ["Shop platform subscription", "None"],
  ["Domain name and hosting", "Paid to the provider you choose"],
  ["Card payments", "The payment provider's fee on each sale"],
];
const NOTES = [
  ["Ready for the next kind of jewelry", "A new kind of jewelry is a new entry in one file, not a new website."],
  ["Your story goes here", `${BRAND} is a placeholder name and the words above are samples. Your own account and one good photograph will take the place of the three facts.`],
];

export default function AboutPage() {
  const strands = BENCH_STRANDS.map((slug) => getProduct(slug)!);
  return (
    <div data-to-foot>
      <section aria-labelledby="about-title">
        <h1 id="about-title" className="relative mx-auto max-w-shop px-gutter pt-8 lg:pt-14">One strand,<br />then another</h1>
        <picture>
          <source media="(min-width: 640px)" srcSet={benchSrcSet("desk")} sizes="100vw" width={BENCH.desk.w} height={BENCH.desk.h} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            data-testid="bench" srcSet={benchSrcSet("phone")} src={benchSrcSet("phone").split(" ")[0]} sizes="100vw" width={BENCH.phone.w} height={BENCH.phone.h}
            loading="eager" fetchPriority="high" alt="Four strands side by side. The first is finished; the other three are still being strung." className="bench block h-auto w-full"
          />
        </picture>
        <div className="bench-words relative mx-auto max-w-shop px-gutter lg:grid lg:grid-cols-12 lg:gap-x-12">
          <div className="lg:col-span-5 lg:col-start-8">
            <p data-testid="lead" className="text-pretty text-read lg:text-[1.5rem]">One fine strand is quiet. Three start a conversation. Five are yours alone. So everything here is made to be combined.</p>
            <p className="mt-2 text-soft">
              On the bench: {strands.map((p, i) => <span key={p.slug}>{i === strands.length - 1 ? " and " : i ? ", " : ""}<Link href={productHref(p)} className="link whitespace-nowrap py-3 text-ink">{p.name}</Link></span>)}.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="what-it-is" className="mx-auto max-w-shop px-gutter pt-section lg:grid lg:grid-cols-12 lg:gap-x-12">
        <h2 id="what-it-is" className="text-balance font-serif text-name-lg font-normal lg:col-span-4">What it is, and what it is not</h2>
        <dl className="mt-10 space-y-12 lg:col-span-7 lg:col-start-6 lg:mt-1 lg:space-y-16">
          {FACTS.map((f) => (
            <div key={f.bead} className="grid grid-cols-[4rem_1fr] gap-x-4 [--b:48px] lg:grid-cols-[7rem_1fr] lg:gap-x-10 lg:[--b:84px]">
              <dt className="col-start-2 text-read font-medium">{f.title}</dt>
              <dd className="col-start-2 mt-2 max-w-[46ch] text-pretty text-soft">{f.text}</dd>
              <span aria-hidden className="bead col-start-1 row-span-2 row-start-1 mt-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={beadSrc(f.bead)} srcSet={largeBeadSrcSet(f.bead)} sizes="(min-width: 1024px) 168px, 96px" alt="" width={384} height={384} loading="lazy" decoding="async" />
              </span>
            </div>
          ))}
        </dl>
        <p className="mt-8 pl-20 lg:col-span-7 lg:col-start-6 lg:pl-[9.5rem]"><Link href="/care" className="link inline-flex min-h-11 items-center">Materials and care</Link></p>
      </section>

      <section className="mx-auto max-w-shop px-gutter pt-section">
        <p className="max-w-[18ch] text-balance font-serif text-[clamp(2.25rem,1.4rem+3.5vw,4.5rem)] leading-[1.05] tracking-[-0.02em]">The next strand is yours to choose.</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
          <Link href="/stack" className={buttonClass("primary", "lg")}>Build a stack</Link>
          <Link href="/shop" className="link inline-flex min-h-11 items-center">All jewelry</Link>
        </div>
      </section>

      <section aria-labelledby="owner" className="mt-section bg-raised">
        <div className="mx-auto max-w-shop px-gutter py-14 lg:grid lg:grid-cols-12 lg:gap-x-12 lg:py-24">
          <h2 id="owner" className="lg:col-span-4">For the owner of this shop</h2>
          <div className="mt-6 lg:col-span-7 lg:col-start-6 lg:mt-0">
            <table data-testid="owner-table" className="w-full text-left">
              <caption className="sr-only">What the owner of this website has, and what still costs money</caption>
              <tbody>
                {OWNER.map(([what, answer]) => (
                  <tr key={what} className="border-b border-line first:border-t max-sm:block max-sm:py-3">
                    <th scope="row" className="py-4 pr-6 align-baseline font-normal text-soft max-sm:block max-sm:p-0 sm:w-1/2">{what}</th>
                    <td className="py-4 align-baseline font-medium max-sm:block max-sm:p-0">{answer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-10 grid gap-x-12 gap-y-7 sm:grid-cols-2">
              {NOTES.map(([title, text]) => <div key={title}><h3>{title}</h3><p className="mt-1 text-pretty text-soft">{text}</p></div>)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
