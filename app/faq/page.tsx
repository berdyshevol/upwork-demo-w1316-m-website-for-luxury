import type { Metadata } from "next";
import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { POLICY } from "@/lib/site";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Questions" };

const link = "link";
const QA: [string, React.ReactNode][] = [
  ["Which size should I choose?", <>Measure your wrist and use the <Link key="l" className={link} href="/size-guide">size guide</Link>. The site remembers your wrist and shows every bracelet in that size.</>],
  ["How many bracelets make a stack?", "Three to five suits most wrists. The stack builder holds up to seven, and you can repeat a favourite."],
  ["Can I change a ready-made stack?", "Yes. On the stack's page, change the metal or size of each piece, or swap it for another."],
  ["Can I send a stack to someone?", "The stack builder gives you a link that opens the same stack on any device, without an account."],
  ["How much is shipping?", `${formatPrice(POLICY.shipping[0].price)} for standard, free from ${formatPrice(POLICY.freeShippingFrom)}. Express is ${formatPrice(POLICY.shipping[1].price)}. Orders leave in ${POLICY.dispatch}.`],
  ["Can I return a piece?", `Yes, unworn, within ${POLICY.returnDays} days.`],
  ["Is gold-filled the same as solid gold?", <>No. It is a bonded layer of 14k gold over a base metal core. More in <Link key="l" className={link} href="/care">materials and care</Link>.</>],
  ["Are these photographs?", "No. Every picture is drawn to scale by the site's own renderer, from the bead size and pattern of the piece. Your own photographs can take their place."],
  ["Is this a real shop?", "Not yet. It is a working demo with a placeholder brand and sample products. No payment is taken."],
];

export default function FaqPage() {
  return (
    <Page title="Questions" narrow>
      <div className="mt-8 divide-y divide-line border-y border-line">
        {QA.map(([q, a]) => (
          <details key={q} className="group">
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 text-lg [&::-webkit-details-marker]:hidden">{q}<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden className="shrink-0 group-open:rotate-45"><path d="M6 0v12M0 6h12" stroke="currentColor" /></svg></summary>
            <p className="pb-6 leading-relaxed text-soft">{a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8">Something else? <Link href="/contact" className={link}>Write to us</Link>.</p>
    </Page>
  );
}
