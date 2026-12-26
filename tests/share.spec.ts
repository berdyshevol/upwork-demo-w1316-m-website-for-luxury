import { test, expect } from "@playwright/test";
import { buildStack } from "./helpers";

// AC4: copying the stack link and opening it in a fresh browser reproduces the same stack (FR6)
test("AC4 share link reproduces the same stack in a fresh browser", async ({ page, browser, baseURL }) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
  await buildStack(page, ["luna-moonstone", "verde-jade", "aurelia"]);
  await expect(page.getByTestId("stack-total")).toHaveText("$234");

  await page.getByRole("button", { name: "Copy share link" }).click();
  await expect(page.getByText("Link copied")).toBeVisible();
  const link = await page.getByTestId("share-link").inputValue();
  expect(link).toContain("/stack?items=");
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toBe(link);

  const fresh = await browser.newContext();
  const p2 = await fresh.newPage();
  await p2.goto(link);
  const items = p2.getByTestId("stack-item");
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText("Luna Moonstone");
  await expect(items.nth(1)).toContainText("Verde Aventurine");
  await expect(items.nth(2)).toContainText("Aurelia");
  await expect(p2.getByTestId("stack-total")).toHaveText("$234");

  // The shared stack becomes the friend's own stack and survives their reload
  await p2.goto("/stack");
  await expect(p2.getByTestId("stack-total")).toHaveText("$234");
  await fresh.close();
});

test("edge: share link with unknown slugs ignores them gracefully", async ({ browser }) => {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto("/stack?items=aurelia,not-a-bracelet,marisol");
  await expect(p.getByTestId("stack-item")).toHaveCount(2);
  await expect(p.getByTestId("stack-total")).toHaveText("$152");
  await ctx.close();
});
