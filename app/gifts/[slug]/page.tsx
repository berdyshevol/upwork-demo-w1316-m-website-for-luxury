import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBundle } from "@/lib/bundles";
import { cleanSize } from "@/lib/gifts";
import { BundleView } from "@/components/bundle-view";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ size?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = getBundle("gift-set", (await params).slug);
  return { title: b?.name ?? "Not found", description: b?.description };
}

export default async function BundlePage({ params, searchParams }: Props) {
  const b = getBundle("gift-set", (await params).slug);
  if (!b) notFound();
  const size = cleanSize((await searchParams).size);
  return <section className="mx-auto max-w-shop px-gutter py-6 lg:py-12"><BundleView key={`${b.slug} ${size}`} bundle={b} size={size} /></section>;
}
