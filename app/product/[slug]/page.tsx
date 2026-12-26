import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { descriptionOf, getProduct, makeRef, selectionFromParams } from "@/lib/catalog";
import { BraceletView } from "@/components/bracelet-view";
import { ProductView } from "@/components/product-view";
import { ProductCard } from "@/components/product-card";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const p = getProduct((await params).slug);
  return p ? { title: p.name, description: descriptionOf(p, selectionFromParams(p, await searchParams)) } : { title: "Not found" };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const p = getProduct((await params).slug);
  if (!p) notFound();
  const query = await searchParams, sel = selectionFromParams(p, query);
  const pairs = p.pairsWith.flatMap((s) => getProduct(s) ?? []);
  return (
    <>
      {p.category === "bracelets"
        ? <BraceletView key={makeRef(p, sel)} product={p} initial={sel} asked={typeof query.size === "string" ? query.size : undefined} />
        : <ProductView key={makeRef(p, sel)} product={p} initial={sel} />}
      <section className="mx-auto max-w-shop px-gutter pb-8 pt-16">
        <h2 className="text-section">{p.category === "bracelets" ? "Stacks well with" : "Worn together"}</h2>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
          {pairs.map((x) => <ProductCard key={x.slug} p={x} related finish={sel.finish} />)}
        </div>
      </section>
    </>
  );
}
