import type { Metadata } from "next";
import Link from "next/link";
import { STACKS } from "@/lib/bundles";
import { Page } from "@/components/page";
import { BundleCard } from "@/components/bundle-card";

export const metadata: Metadata = { title: "Ready-made stacks" };

export default function StacksPage() {
  return (
    <Page title={<><span className="whitespace-nowrap">Ready-made</span> stacks</>} intro={<>Combinations that already work. Every piece can be swapped, resized or left as it is. Rather start from nothing? <Link href="/stack" className="link">Build your own</Link>.</>}>
      <div className="mt-8 grid gap-x-4 gap-y-10 sm:gap-x-8 grid-cols-2 lg:grid-cols-4">{STACKS.map((b) => <BundleCard key={b.slug} b={b} />)}</div>
    </Page>
  );
}
