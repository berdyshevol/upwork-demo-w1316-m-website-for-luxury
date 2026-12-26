import type { Metadata } from "next";
import { parseItemsParam } from "@/lib/catalog";
import { StackBuilder } from "@/components/stack-builder";

export const metadata: Metadata = { title: "Build your stack" };

type Props = { searchParams: Promise<{ items?: string | string[] }> };

export default async function StackPage({ searchParams }: Props) {
  const shared = parseItemsParam((await searchParams).items);
  return <StackBuilder key={shared?.join() ?? ""} shared={shared} />;
}
