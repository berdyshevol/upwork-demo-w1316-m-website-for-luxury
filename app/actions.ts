"use server";
import { revalidatePath } from "next/cache";
import { MAX_STACK } from "@/lib/catalog";
import { readStack, writeStack } from "@/lib/store";

export async function addToStack(slug: string): Promise<string[]> {
  const cur = await readStack();
  const next = await writeStack([...cur, slug].slice(-MAX_STACK));
  revalidatePath("/", "layout");
  return next;
}
