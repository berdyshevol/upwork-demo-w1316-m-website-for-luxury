import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBundle } from "@/lib/bundles";
import { BundleView } from "@/components/bundle-view";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = getBundle("gift-set", (await params).slug);
  return { title: b?.name ?? "Not found", description: b?.description };
}

export default async function BundlePage({ params }: Props) {
  const b = getBundle("gift-set", (await params).slug);
  if (!b) notFound();
  return <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12"><BundleView key={b.slug} bundle={b} /></section>;
}
