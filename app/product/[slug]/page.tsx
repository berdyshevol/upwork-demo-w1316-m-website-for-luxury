import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { descriptionOf, getProduct, makeRef, selectionFromParams } from "@/lib/catalog";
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
  const sel = selectionFromParams(p, await searchParams);
  const pairs = p.pairsWith.flatMap((s) => getProduct(s) ?? []);
  return (
    <>
      <ProductView key={makeRef(p, sel)} product={p} initial={sel} />
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <h2 className="text-3xl sm:text-4xl">{p.category === "bracelets" ? "Stacks well with" : "Worn together"}</h2>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3">
          {pairs.map((x) => <ProductCard key={x.slug} p={x} related finish={sel.finish} />)}
        </div>
      </section>
    </>
  );
}
