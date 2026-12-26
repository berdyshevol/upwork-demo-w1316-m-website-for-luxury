import type { Metadata } from "next";
import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { POLICY } from "@/lib/site";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Questions" };

const link = "underline underline-offset-4";
const QA: [string, React.ReactNode][] = [
  ["Which size should I choose?", <>Measure your wrist and use the <Link key="l" className={link} href="/size-guide">size guide</Link>. It asks how loosely you like a bracelet to sit.</>],
  ["How many bracelets make a stack?", "Three to five suits most wrists. The stack builder holds up to twelve, and you can repeat a favourite."],
  ["Can I change a ready-made stack?", "Yes. On the stack's page, change the metal or size of each piece, or swap it for another."],
  ["Can I send a stack to someone?", "The stack builder gives you a link that opens the same stack on any device, without an account."],
  ["How much is shipping?", `${formatPrice(POLICY.shipping[0].price)} for standard, free from ${formatPrice(POLICY.freeShippingFrom)}. Express is ${formatPrice(POLICY.shipping[1].price)}. Orders leave in ${POLICY.dispatch}.`],
  ["Can I return a piece?", `Yes, unworn, within ${POLICY.returnDays} days.`],
  ["Is gold-filled the same as solid gold?", <>No. It is a bonded layer of 14k gold over a base metal core. More in <Link key="l" className={link} href="/care">materials and care</Link>.</>],
  ["Is this a real shop?", "Not yet. It is a working demo with a placeholder brand and sample products. No payment is taken."],
];

export default function FaqPage() {
  return (
    <Page title="Questions" narrow>
      <div className="mt-8 divide-y divide-sand border-y border-sand">
        {QA.map(([q, a]) => (
          <details key={q} className="group">
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 font-serif text-xl [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="font-sans font-light group-open:rotate-45">+</span></summary>
            <p className="pb-6 leading-relaxed text-taupe">{a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8">Something else? <Link href="/contact" className={link}>Write to us</Link>.</p>
    </Page>
  );
}
