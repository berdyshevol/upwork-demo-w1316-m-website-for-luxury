import { test, expect } from "@playwright/test";

// AC1: catalog + product detail render with luxury styling on ~375px phone and desktop (FR1, FR2, FR7)
for (const vp of [
  { name: "phone", width: 375, height: 812 },
  { name: "desktop", width: 1440, height: 900 },
]) {
  test(`AC1 catalog and product detail render at ${vp.name} width`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByTestId("product-card").first()).toBeVisible();

    await page.goto("/shop");
    const cards = page.getByTestId("product-card");
    await expect(cards).toHaveCount(19);
    const first = cards.first();
    await expect(first.getByTestId("product-name")).toHaveText("Aurelia");
    await expect(first.getByTestId("product-material")).toContainText("gold");
    await expect(first.getByTestId("product-price")).toHaveText("$68");
    await expect(first.getByTestId("product-image")).toBeVisible();

    // Editorial serif headings, not a default sans template
    const h1Font = await page.getByRole("heading", { level: 1 }).evaluate((el) => getComputedStyle(el).fontFamily);
    expect(h1Font.toLowerCase()).toContain("cormorant");
    // Muted luxe palette background (ivory), not plain white
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).not.toBe("rgb(255, 255, 255)");
    // No horizontal scroll on phone
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    await first.getByRole("link").click();
    await expect(page).toHaveURL(/\/product\/aurelia$/);
    await expect(page.getByRole("heading", { level: 1, name: "Aurelia" })).toBeVisible();
    await expect(page.getByTestId("product-description")).toContainText("gold-filled");
    await expect(page.getByTestId("product-hero-image")).toBeVisible();
    await expect(page.getByTestId("product-price")).toHaveText("$68");
    await expect(page.getByRole("button", { name: "Add to stack" })).toBeVisible();
    const overflow2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow2).toBeLessThanOrEqual(1);
  });
}

test("edge: unknown product slug shows a graceful not-found page", async ({ page }) => {
  const res = await page.goto("/product/does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("This piece isn't in the collection")).toBeVisible();
});
