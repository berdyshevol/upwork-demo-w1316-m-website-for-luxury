import { test, expect } from "@playwright/test";
import { addFromProduct, buildStack } from "./helpers";

// AC2: adding and removing bracelets updates the stack total instantly and survives a reload (FR3, FR6)
test("AC2 add and remove update total instantly and survive a reload", async ({ page }) => {
  await page.goto("/stack");
  await expect(page.getByText("Your stack is waiting")).toBeVisible();
  await expect(page.getByTestId("stack-total")).toHaveText("$0");

  // Scenario 1: browse catalog, open detail, add it + two others
  await page.goto("/shop");
  await page.getByTestId("product-card").filter({ hasText: "Aurelia" }).click();
  await page.getByRole("button", { name: "Add to stack" }).click();
  await expect(page.getByText("Added to your stack")).toBeVisible();
  await expect(page.getByTestId("stack-count")).toHaveText("1");

  await addFromProduct(page, "marisol");
  await addFromProduct(page, "noir-onyx");
  await page.goto("/stack");
  await expect(page.getByTestId("stack-item")).toHaveCount(3);
  await expect(page.getByTestId("stack-total")).toHaveText("$210");

  // Add straight from the configurator's picker
  await page.getByRole("button", { name: "Add Ivory Heishi to stack" }).click();
  await expect(page.getByTestId("stack-item")).toHaveCount(4);
  await expect(page.getByTestId("stack-total")).toHaveText("$252");

  await page.getByRole("button", { name: "Remove Marisol from stack" }).click();
  await expect(page.getByTestId("stack-item")).toHaveCount(3);
  await expect(page.getByTestId("stack-total")).toHaveText("$168");

  await page.reload();
  await expect(page.getByTestId("stack-item")).toHaveCount(3);
  await expect(page.getByTestId("stack-total")).toHaveText("$168");
  await expect(page.getByTestId("stack-item").filter({ hasText: "Marisol" })).toHaveCount(0);

  // also survives navigating away and back (cookie, not URL)
  await page.goto("/shop");
  await expect(page.getByTestId("stack-count")).toHaveText("3");
  await page.goto("/stack");
  await expect(page.getByTestId("stack-total")).toHaveText("$168");
});

test("edge: clearing the stack returns to the empty state and $0", async ({ page }) => {
  await buildStack(page, ["aurelia", "celeste-lapis"]);
  await expect(page.getByTestId("stack-total")).toHaveText("$140");
  await page.getByRole("button", { name: "Clear stack" }).click();
  await expect(page.getByTestId("stack-item")).toHaveCount(0);
  await expect(page.getByTestId("stack-total")).toHaveText("$0");
  await page.reload();
  await expect(page.getByText("Your stack is waiting")).toBeVisible();
});
