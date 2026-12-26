import { test, expect, type Page } from "@playwright/test";
import { needsLetter, parseRef, productHref } from "../lib/catalog";
import { decodeCart } from "../lib/shop-state";
import { addFromProduct, buildStack } from "./helpers";

// AC2: adding and removing bracelets updates the stack total instantly and survives a reload (FR3, FR6)
test("AC2 add and remove update total instantly and survive a reload", async ({ page }) => {
  await page.goto("/stack");
  await expect(page.getByText("Your stack is waiting")).toBeVisible();
  await expect(page.getByTestId("stack-total")).toHaveText("$0");

  // Scenario 1: browse catalog, open detail, add it + two others
  await page.goto("/shop");
  await page.getByTestId("product-card").first().getByRole("link").click();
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

const buy = (page: Page, name: string | RegExp) => page.getByRole("region", { name: "Your stack" }).locator("xpath=following-sibling::div").getByRole("button", { name });
const cookie = async (page: Page, name: string) => decodeURIComponent((await page.context().cookies()).find((c) => c.name === name)?.value ?? "");

test("a reference says whether the letter was chosen, and a bag never holds an open one", () => {
  const open = parseRef("cordelia-initial~silver")!, a = parseRef("cordelia-initial~silver~A")!;
  expect([open.ref, needsLetter(open), productHref(open.product, open.sel)]).toEqual(["cordelia-initial~silver", true, "/product/cordelia-initial?finish=silver"]);
  expect([a.ref, needsLetter(a), productHref(a.product, a.sel)]).toEqual(["cordelia-initial~silver~A", false, "/product/cordelia-initial?finish=silver&initial=A"]);
  expect(needsLetter(parseRef("aurelia")!)).toBe(false);
  // Bags from before letters were always named: their A was chosen on the product page.
  expect(decodeCart("cordelia-initial*2,cordelia-initial~A")).toEqual([{ ref: "cordelia-initial~A", qty: 3 }]);
});

test("the letter is asked for before the stack can go into the bag, also when it is an A", async ({ page }) => {
  await page.goto("/stack");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Add Cordelia Initial to stack" }).click();
  const letter = page.locator("#stack-letter"), inList = page.getByLabel("Letter for Cordelia Initial, position 1");
  await expect(page.getByTestId("letter-question")).toContainText("Which letter for Cordelia Initial?");
  await expect(letter).toHaveValue("");
  await expect(inList).toHaveValue("");
  await expect(page.getByTestId("stack-item")).toContainText("Shown with the letter A, until you choose one");
  await buy(page, "Choose a letter").click();
  await expect(letter).toBeFocused();
  await expect(letter).toBeInViewport();
  await expect(page.getByTestId("cart-count")).toHaveText("0");

  // The wrist and the metal do not answer for the visitor, and neither does a reload.
  await page.getByLabel("Metal for Cordelia Initial, position 1").selectOption("silver");
  await page.getByTestId("wrist").fill("54");
  await expect(inList).toHaveValue("");
  await page.reload();
  await expect(buy(page, "Choose a letter")).toBeVisible();

  await letter.focus();
  await letter.selectOption("A");
  await expect(letter).toBeFocused(); // it stays while the keyboard goes through the letters
  await expect(inList).toHaveValue("A");
  await expect(page.getByTestId("stack-item")).not.toContainText("Shown with");
  await page.reload();
  await expect(inList).toHaveValue("A");
  await buy(page, "Add this to bag, $70").click();
  await expect(page.getByRole("dialog").getByTestId("cart-line")).toContainText("Letter A, Extended");
  expect(await cookie(page, "eleve-cart")).toBe("cordelia-initial~silver~A~extended");
});

test("a shared link without a letter asks for it, and leaves the visitor's own stack alone", async ({ page, baseURL }) => {
  await page.goto("/stack?items=aurelia,cordelia-initial");
  await page.waitForLoadState("networkidle");
  await expect(buy(page, "Choose a letter")).toBeVisible();
  await page.context().addCookies([{ name: "eleve-stack", value: encodeURIComponent('["marisol"]'), url: baseURL! }]);
  await page.goto("/stack?items=aurelia,cordelia-initial");
  await page.waitForLoadState("networkidle");
  await buy(page, "Choose a letter").click();
  await page.locator("#stack-letter").selectOption("M");
  await expect(page).toHaveURL(/items=aurelia,cordelia-initial~M$/);
  await buy(page, "Add these 2 to bag, $144").click();
  await expect(page.getByTestId("cart-count")).toHaveText("2");
  expect(await cookie(page, "eleve-cart")).toBe("aurelia,cordelia-initial~M");
  expect(await cookie(page, "eleve-stack")).toBe('["marisol"]');
});

test("a letter piece swapped into a ready-made stack asks for its letter", async ({ page }) => {
  await page.goto("/stacks/after-dark");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/^Swap piece 1/).selectOption("cordelia-initial");
  await expect(page.getByRole("button", { name: "Choose a letter" })).toBeDisabled();
  await page.getByLabel(/^Letter for piece 1/).selectOption("K");
  await page.getByRole("button", { name: "Add all to bag" }).click();
  expect(await cookie(page, "eleve-cart")).toMatch(/^cordelia-initial~K,/);
});
