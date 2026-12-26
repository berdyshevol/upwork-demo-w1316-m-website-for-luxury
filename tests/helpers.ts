import { expect, type Page } from "@playwright/test";

export async function addFromProduct(page: Page, slug: string) {
  await page.goto(`/product/${slug}`);
  const btn = page.getByRole("button", { name: "Add to stack" });
  await btn.click();
  await expect(page.getByText("Added to your stack")).toBeVisible();
}

export async function buildStack(page: Page, slugs: string[]) {
  for (const s of slugs) await addFromProduct(page, s);
  await page.goto("/stack");
  await expect(page.getByTestId("stack-item")).toHaveCount(slugs.length);
}
