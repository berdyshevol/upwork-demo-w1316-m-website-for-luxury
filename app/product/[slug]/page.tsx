import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { descriptionOf, getProduct, makeRef, selectionFromParams } from "@/lib/catalog";
import { BraceletView } from "@/components/bracelet-view";
import { ProductView } from "@/components/product-view";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const p = getProduct((await params).slug);
  return p ? { title: p.name, description: descriptionOf(p, selectionFromParams(p, await searchParams)) } : { title: "Not found" };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const p = getProduct((await params).slug);
  if (!p) notFound();
  const query = await searchParams, sel = selectionFromParams(p, query);
  // Another variant or another design starts afresh; the choices made on the page itself stay on it.
  return p.category === "bracelets"
    ? <BraceletView key={makeRef(p, sel)} product={p} initial={sel} asked={typeof query.size === "string" ? query.size : undefined} askedLetter={!!p.options.initial && query.initial === sel.initial} />
    : <ProductView key={makeRef(p, sel)} product={p} initial={sel} />;
}
