import type { Metadata } from "next";
import { BRACELETS, parseItemsParam } from "@/lib/catalog";
import { readStack } from "@/lib/store";
import { StackBuilder } from "@/components/stack-builder";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Build your stack — Elevé" };

type Props = { searchParams: Promise<{ items?: string | string[] }> };

export default async function StackPage({ searchParams }: Props) {
  const mine = await readStack();
  const shared = parseItemsParam((await searchParams).items);
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="eyebrow">The configurator</p>
      <h1 className="mt-4 text-5xl sm:text-6xl">Build your stack</h1>
      <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-taupe">
        Add bracelets in the order you&apos;d wear them, from wrist upward. Repeat a favourite if you like — stacks of three to five feel most considered.
      </p>
      <StackBuilder mine={mine} shared={shared} catalog={BRACELETS} />
    </section>
  );
}
