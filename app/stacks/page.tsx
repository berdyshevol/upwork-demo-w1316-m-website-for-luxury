import type { Metadata } from "next";
import Link from "next/link";
import { STACKS } from "@/lib/bundles";
import { Page } from "@/components/page";
import { BundleCard } from "@/components/bundle-card";

export const metadata: Metadata = { title: "Ready-made stacks" };

export default function StacksPage() {
  return (
    <Page title="Ready-made stacks" intro={<>Combinations that already work. Every piece can be swapped, resized or left as it is. Rather start from nothing? <Link href="/stack" className="underline underline-offset-4">Build your own</Link>.</>}>
      <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{STACKS.map((b) => <BundleCard key={b.slug} b={b} />)}</div>
    </Page>
  );
}
