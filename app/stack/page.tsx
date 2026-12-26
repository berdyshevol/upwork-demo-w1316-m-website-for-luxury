import type { Metadata } from "next";
import { parseItemsParam } from "@/lib/catalog";
import { Page } from "@/components/page";
import { StackBuilder } from "@/components/stack-builder";

export const metadata: Metadata = { title: "Build your stack" };

type Props = { searchParams: Promise<{ items?: string | string[] }> };

export default async function StackPage({ searchParams }: Props) {
  const shared = parseItemsParam((await searchParams).items);
  return (
    <Page title="Build your stack" intro="Add bracelets in the order you would wear them. Repeat a favourite if you like; three to five usually feels right.">
      <StackBuilder key={shared?.join() ?? ""} shared={shared} />
    </Page>
  );
}
