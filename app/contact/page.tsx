import type { Metadata } from "next";
import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { cleanTopic } from "@/lib/contact";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = { title: "Contact" };

const HELP = [["/size-guide", "How to measure a wrist"], ["/shipping", "Shipping and returns"], ["/care", "Materials and care"]];

type Props = { searchParams: Promise<{ about?: string | string[]; piece?: string | string[] }> };

export default async function ContactPage({ searchParams }: Props) {
  const { about, piece } = await searchParams, topic = cleanTopic(about), slug = typeof piece === "string" ? getProduct(piece)?.slug ?? null : null;
  return (
    <section className="mx-auto max-w-shop px-gutter pt-8 lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:pt-14">
      <noscript><style>{".needs-js { display: none !important }"}</style></noscript>
      <div className="lg:col-span-5">
        <h1>Write to us</h1>
        <p className="mt-4 max-w-[36ch] text-pretty text-lg text-soft">This is a demo: you can try the letter, but nothing is sent or kept.</p>
      </div>
      <div className="mt-8 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:mt-0"><ContactForm key={`${topic} ${slug}`} about={topic} piece={slug} /></div>
      <ul className="mt-8 lg:col-span-5 lg:mt-10">{HELP.map(([href, label]) => <li key={href}><Link href={href} className="link inline-flex min-h-11 items-center">{label}</Link></li>)}</ul>
    </section>
  );
}
