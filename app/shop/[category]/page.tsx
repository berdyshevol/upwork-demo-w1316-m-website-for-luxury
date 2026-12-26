import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORIES, PRODUCTS, type Category } from "@/lib/catalog";
import { ShopPage } from "@/components/shop-page";

type Props = { params: Promise<{ category: string }> };
const find = (id: string) => (Object.hasOwn(CATEGORIES, id) ? CATEGORIES[id as Category] : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = find((await params).category);
  return { title: c?.label ?? "Not found", description: c?.intro };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const c = find(category);
  if (!c) notFound();
  return <ShopPage title={c.label} href={`/shop/${category}`} products={PRODUCTS.filter((p) => p.category === category)} />;
}
