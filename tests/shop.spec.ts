import { test, expect, type Page } from "@playwright/test";

const names = (page: Page) => page.getByTestId("product-card").getByTestId("product-name").allInnerTexts();
const drawer = (page: Page) => page.getByTestId("cart-drawer");

/** Sort and filter unfolds in the page on a desktop and is a sheet on a phone; the choices are the same. */
const panel = async (page: Page, isMobile: boolean) => {
  await page.getByRole("button", { name: /^Sort and filter/ }).click();
  return isMobile ? page.getByRole("dialog", { name: "Sort and filter" }) : page.getByRole("region", { name: "Sort and filter" });
};

test("collection: filters narrow the grid, live in the URL, survive a reload and clear", async ({ page, isMobile }) => {
  await page.goto("/shop/bracelets");
  const cards = page.getByTestId("product-card");
  await expect(cards).toHaveCount(14);

  const filters = await panel(page, isMobile);
  await filters.getByRole("checkbox", { name: /^Pearl/ }).check();
  await filters.getByRole("checkbox", { name: /^Grey pearl/ }).check();
  if (isMobile) await page.getByRole("button", { name: "View 2 pieces" }).click();
  await expect(cards).toHaveCount(2);
  await expect(page).toHaveURL(/stone=pearl,grey-pearl/);

  await page.reload();
  await expect(cards).toHaveCount(2);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(cards).toHaveCount(14);
  await expect(page).toHaveURL(/\/shop\/bracelets$/);

  // Filters combine: every shown number matches what the grid then shows
  await page.goto("/shop?type=bracelets&stone=lapis,aventurine&size=petite");
  expect(await names(page)).toEqual(["Celeste Lapis", "Verde Aventurine"]);
  await page.goto("/shop?type=rings&stone=pearl");
  await expect(page.getByText("Nothing with pearl")).toBeVisible();
  await page.getByRole("button", { name: "Clear everything" }).click();
  await expect(cards).toHaveCount(19);
});

test("collection: sorting by price and name, kept in the URL", async ({ page, isMobile }) => {
  await page.goto("/shop");
  const sort = await panel(page, isMobile), by = (name: string) => sort.getByRole("radio", { name }).check(), first = page.getByTestId("product-name").first();
  await by("Price, low to high");
  await expect(page).toHaveURL(/sort=price-asc/);
  await expect(first).toHaveText("Ivory Heishi");
  const prices = (await page.getByTestId("product-price").allInnerTexts()).map((t) => Number(t.replace("$", "")));
  expect(prices.at(-1)).toBeGreaterThan(100);
  await by("Price, high to low");
  await expect(first).toHaveText("Marisol Choker");
  await by("Newest");
  await expect(first).toHaveText("Filament Ring");
  await by("Name, A to Z");
  await expect(first).toHaveText("Aurelia");
  const sorted = await names(page);
  expect(sorted).toEqual([...sorted].sort((a, b) => a.localeCompare(b)));
});

test("card: a metal swatch changes price, material and the product link", async ({ page }) => {
  await page.goto("/shop");
  const card = page.getByTestId("product-card").first();
  await card.getByRole("radio", { name: "sterling silver" }).check({ force: true });
  await expect(card.getByTestId("product-price")).toHaveText("$54");
  await expect(card.getByTestId("product-material")).toContainText("sterling silver");
  await card.getByRole("link").click();
  await expect(page).toHaveURL(/\/product\/aurelia\?finish=silver$/);
  await expect(page.getByTestId("product-price")).toHaveText("$54");
});

test("product: options change the price and the URL, and the cart survives a reload", async ({ page }) => {
  await page.goto("/product/aurelia");
  await page.getByRole("radio", { name: "sterling silver" }).check({ force: true });
  await page.getByText("Extended", { exact: true }).click();
  await expect(page.getByTestId("product-price")).toHaveText("$60");
  await expect(page).toHaveURL(/finish=silver&size=extended/);
  await page.reload();
  await expect(page.getByTestId("product-price")).toHaveText("$60");

  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await drawer(page).getByRole("button", { name: /^One more Aurelia/ }).click();
  await expect(drawer(page)).toBeVisible();
  await expect(drawer(page).getByTestId("cart-line")).toContainText("Sterling silver, Extended");
  await expect(drawer(page).getByTestId("cart-subtotal")).toHaveText("$120");
  await expect(drawer(page).getByTestId("free-shipping")).toContainText("Add $30 more");

  await page.reload();
  await expect(page.getByTestId("cart-count")).toHaveText("2");
  await page.goto("/cart");
  await expect(page.getByTestId("cart-line")).toHaveCount(1);
  await page.getByRole("button", { name: /^One more Aurelia/ }).click();
  await expect(page.getByTestId("line-total")).toHaveText("$180");
  await expect(page.getByTestId("free-shipping")).toContainText("free on this order");
  await page.reload();
  await expect(page.getByTestId("cart-total")).toHaveText("$180");
  await page.getByRole("button", { name: /^Remove Aurelia/ }).click();
  await expect(page.getByText("Your bag is empty")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Your bag is empty")).toBeVisible();
});

test("product: sold-out pieces and choices cannot be bought", async ({ page }) => {
  await page.goto("/product/ombrine");
  await expect(page.getByRole("button", { name: "Sold out", exact: true }).first()).toBeDisabled();
  await page.goto("/product/solenne?finish=rose&size=petite");
  await expect(page.getByRole("button", { name: "Sold out", exact: true }).first()).toBeDisabled();
  await page.getByText("Classic", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Add to bag", exact: true })).toBeEnabled();
});

test("product: nothing that cannot be bought says when it leaves, in any metal or size", async ({ page }) => {
  const main = page.getByRole("main"), promise = /leaves (the studio )?in/i;
  await page.goto("/product/ombrine");
  await expect(main.getByRole("button", { name: "Sold out", exact: true }).first()).toBeDisabled();
  await expect(main).not.toContainText(promise);
  await expect(main).toContainText("Not available to order right now");
  // Only one metal in one size is sold out: the words follow the choice, both ways.
  await page.goto("/product/solenne?finish=rose&size=petite");
  await expect(main).not.toContainText(promise);
  await page.getByText("Classic", { exact: true }).click();
  await expect(page.getByTestId("buying-row")).toContainText("Leaves in 3 to 5 business days");
  await expect(page.getByTestId("care")).toContainText("Leaves the studio in 3 to 5 business days");
  await expect(main).not.toContainText("Not available to order");
  await main.getByRole("button", { name: /^Petite/ }).click();
  await expect(main).not.toContainText(promise);
  // A size that is not made cannot be bought either.
  await page.goto("/product/ombrine?size=grand");
  await expect(main).not.toContainText(promise);
  // The other kind of product page.
  await page.goto("/product/perla-drops");
  await expect(page.getByTestId("buying-row")).toContainText("Leaves in 3 to 5 business days");
});

test("product: the wrist picks a size, and the letter piece keeps its letter", async ({ page }) => {
  await page.goto("/product/cordelia-initial");
  await page.getByLabel("Letter").selectOption("M");
  await page.getByTestId("wrist").fill("50");
  await expect(page.getByTestId("reading")).toHaveText("6¼ in wrist: Generous, about 62 beads");
  await expect(page).toHaveURL(/initial=M&size=generous/);
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(drawer(page).getByTestId("cart-line")).toContainText("Letter M, Generous");
});

test("quick add asks for the size", async ({ page }) => {
  await page.goto("/shop/bracelets");
  await page.getByRole("button", { name: "Quick add Marisol" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Petite", { exact: true }).click();
  await dialog.getByRole("button", { name: /^Add to bag/ }).click();
  await expect(drawer(page)).toBeHidden(); // the collection stays open for the next piece
  await page.getByRole("button", { name: /^View bag/ }).click();
  await expect(drawer(page).getByTestId("cart-line")).toContainText("Petite");
});

test("search suggests products while typing and opens the full results", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByLabel("Search jewelry").fill("pearl");
  await expect(page.getByTestId("search-hit").first()).toContainText("Marisol");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/shop\?q=pearl/);
  await expect(page.getByTestId("product-card").first()).toBeVisible();
  // An accent in the name must not be needed to find it
  await page.goto("/shop?q=rose+quartz");
  await expect(page.getByTestId("product-name").first()).toHaveText("Rosé Quartz");
});

test("ready-made stack: pieces are priced, swappable and go to the cart together", async ({ page }) => {
  await page.goto("/stacks");
  await page.getByTestId("bundle-card").first().click();
  await expect(page).toHaveURL(/\/stacks\/signature-five$/);
  await expect(page.getByTestId("bundle-piece")).toHaveCount(5);
  await expect(page.getByTestId("bundle-total")).toHaveText("$350");
  await page.getByLabel("Swap piece 5, Noir Onyx").selectOption("ivory-heishi");
  await expect(page.getByTestId("bundle-total")).toHaveText("$334");
  await page.getByRole("button", { name: "Add all to bag" }).click();
  await expect(drawer(page).getByTestId("cart-subtotal")).toHaveText("$334");
  await expect(drawer(page).getByTestId("cart-line")).toHaveCount(4); // Aurelia twice is one line of two
});

test("a ready-made stack opens in the builder, and only when asked", async ({ page }) => {
  await page.goto("/stacks/pearl-hour");
  await page.waitForLoadState("networkidle");
  const cookie = async () => (await page.context().cookies()).find((c) => c.name === "eleve-stack");
  expect(await cookie()).toBeUndefined(); // merely looking must not change the visitor's stack
  await page.getByRole("link", { name: "Open in the stack builder" }).click();
  await expect(page.getByTestId("stack-item")).toHaveCount(3);
});

test("stack builder: reorder, resize, change metal, add the whole stack to the cart", async ({ page }) => {
  await page.goto("/stack?items=aurelia,marisol");
  const items = page.getByTestId("stack-item");
  await page.getByRole("button", { name: "Move Marisol up, position 2" }).click();
  await expect(items.first()).toContainText("Marisol");
  await page.getByTestId("wrist").fill("42");
  await page.getByLabel("Metal for Aurelia, position 2").selectOption("silver");
  await expect(page.getByTestId("stack-total")).toHaveText("$138");
  await page.reload();
  await expect(items.first()).toContainText("Marisol");
  await expect(page.getByTestId("stack-total")).toHaveText("$138");
  await expect(page.getByTestId("share-link")).toHaveValue(/items=marisol~petite,aurelia~silver~petite$/);
  await page.getByRole("button", { name: "Add these 2 to bag, $138" }).click();
  await expect(drawer(page).getByTestId("cart-line")).toHaveCount(2);
  await expect(drawer(page).getByTestId("cart-subtotal")).toHaveText("$138");
});

test("a shared stack never replaces your own without asking", async ({ page }) => {
  await page.goto("/stack?items=aurelia");
  await expect(page.getByTestId("stack-item")).toHaveCount(1);
  await page.goto("/stack?items=marisol,duet");
  await expect(page.getByText("You're viewing a shared stack.")).toBeVisible();
  await page.getByRole("button", { name: "Back to mine" }).click();
  await expect(page.getByTestId("stack-item")).toHaveCount(1);
  await expect(page.getByTestId("stack-item")).toContainText("Aurelia");
});

test("checkout: a marked demo step, no card fields, order page survives a reload", async ({ page }) => {
  await page.goto("/product/marisol");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await drawer(page).getByRole("link", { name: "View bag or write a gift card" }).click();
  await page.getByRole("checkbox", { name: /gift/ }).check();
  await page.getByLabel(/Message on the card/).fill("100% yours, Léa");
  await page.reload();
  await expect(page.getByLabel(/Message on the card/)).toHaveValue("100% yours, Léa");
  await page.getByRole("main").getByRole("link", { name: "Continue to demo checkout" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Demo checkout" })).toBeVisible();
  await expect(page.getByRole("main").locator("input[type=text], input[type=tel], input[type=email], input[type=number], iframe")).toHaveCount(0);
  await expect(page.getByTestId("order-total")).toHaveText("$92");
  await page.getByRole("radio", { name: /Express/ }).check();
  await expect(page.getByTestId("order-total")).toHaveText("$106");
  await page.getByRole("button", { name: "Place demo order" }).click();

  await expect(page).toHaveURL(/\/checkout\/complete$/);
  await expect(page.getByTestId("order-id")).toHaveText(/^DEMO-/);
  await expect(page.getByText("Nothing was charged")).toBeVisible();
  await expect(page.getByTestId("order-gift")).toContainText("100% yours, Léa");
  await expect(page.getByTestId("cart-count")).toHaveText("0");
  await page.reload();
  await expect(page.getByTestId("order-line")).toHaveCount(1);
  await expect(page.getByTestId("order-total")).toHaveText("$106");
});

test("wishlist works without an account", async ({ page }) => {
  await page.goto("/shop");
  await page.getByRole("button", { name: "Save Marisol to wishlist" }).click();
  await page.goto("/wishlist");
  await expect(page.getByTestId("product-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Save Marisol to wishlist" }).click();
  await expect(page.getByText("Nothing saved yet")).toBeVisible();
});

test("broken or tampered cookies and links never break a page", async ({ page, baseURL }) => {
  await page.context().addCookies(
    [["eleve-cart", "aurelia*999,ghost*2,marisol*-1"], ["eleve-stack", "%7Bbad"], ["eleve-gift", "null"], ["eleve-wishlist", "%E0%A4%A"], ["eleve-order", "%5B%5D"]]
      .map(([name, value]) => ({ name, value, url: baseURL! })),
  );
  for (const path of ["/", "/cart", "/checkout", "/checkout/complete", "/stack", "/wishlist", "/shop?sort=nope&material=wood&price=", "/product/aurelia?size=huge&finish=silver&finish=rose"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await page.goto("/cart");
  await expect(page.getByTestId("line-qty")).toHaveText("10");
});

test("every page opens without errors, sideways scroll or a missing heading", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${page.url()} ${m.text()}`));
  for (const path of ["/", "/shop", "/shop/bracelets", "/shop/necklaces", "/shop/earrings", "/shop/rings", "/product/aurelia", "/product/perla-drops", "/product/filament-ring", "/stack", "/stacks", "/stacks/after-dark", "/gifts", "/gifts/her-letter", "/cart", "/checkout", "/checkout/complete", "/wishlist", "/about", "/care", "/shipping", "/size-guide", "/faq", "/contact", "/settings"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test("navigation: the shop menu works by keyboard; phones get a full menu", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) {
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "Necklaces" }).first().click();
  } else {
    const shop = page.getByRole("button", { name: "Shop", exact: true });
    await shop.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#shop-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#shop-menu")).toBeHidden();
    await expect(shop).toBeFocused();
    await page.keyboard.press("Enter");
    await page.locator("#shop-menu").getByRole("link", { name: "Necklaces" }).click();
  }
  await expect(page).toHaveURL(/\/shop\/necklaces$/);
  await expect(page.getByTestId("product-card")).toHaveCount(2);
  if (isMobile) await expect(page.getByRole("dialog")).toBeHidden();
});

test("phone: price and options come early, and the buy bar follows", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.goto("/product/aurelia");
  const title = await page.getByRole("heading", { level: 1 }).boundingBox();
  expect(title!.y).toBeLessThan(700);
  await page.getByTestId("product-description").scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 900);
  await expect(page.getByTestId("buy-bar")).toBeVisible();
  await page.getByRole("button", { name: "Add Aurelia to bag" }).click();
  await expect(drawer(page).getByTestId("cart-line")).toHaveCount(1);
});

test("search says the price the cards and the product page say, with and without a wrist", async ({ page, baseURL }) => {
  const priceIn = async (name: string) => (await page.getByTestId("search-hit").filter({ has: page.getByText(name, { exact: true }) }).getByTestId("search-price").innerText()).trim();
  for (const wrist of ["", "54"]) {
    if (wrist) await page.context().addCookies([{ name: "eleve-wrist", value: wrist, url: baseURL! }]);
    for (const name of ["Marisol", "Luna Moonstone", "Aurelia", "Cordelia Initial", "Marisol Choker"]) {
      await page.goto(`/shop?q=${encodeURIComponent(name)}`);
      const card = page.getByTestId("product-card").filter({ has: page.getByRole("heading", { name, exact: true }) });
      const said = (await card.getByTestId("product-price").locator("xpath=..").innerText()).trim();
      await page.waitForLoadState("networkidle");
      await page.getByRole("button", { name: "Search", exact: true }).click();
      await page.getByLabel("Search jewelry").fill(name);
      expect(await priceIn(name), `${name}, wrist ${wrist || "unknown"}`).toBe(said);
    }
  }
  await page.getByLabel("Search jewelry").fill("marisol");
  expect(await priceIn("Marisol")).toBe("$92");
  await page.getByLabel("Search jewelry").fill("luna");
  await expect(page.getByTestId("search-hit")).toContainText("Not made in Extended");
  await page.getByLabel("Search jewelry").fill("marisol");
  await page.getByTestId("search-hit").first().click();
  await expect(page.getByTestId("product-price").first()).toHaveText("$92");
});

test("every link that can be reached has a name, and a single piece is one stop, not two", async ({ page }) => {
  for (const path of ["/", "/shop", "/shop/bracelets", "/shop/earrings", "/shop/rings", "/product/aurelia", "/stack?items=aurelia", "/stacks", "/stacks/after-dark", "/gifts", "/gifts/her-letter", "/about", "/size-guide"]) {
    await page.goto(path);
    const bare = await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
      .filter((a) => !a.closest('[aria-hidden="true"]') && !(a.getAttribute("aria-label") || a.textContent?.trim() || [...a.querySelectorAll("img")].some((i) => i.alt) || a.querySelector("[aria-label]")))
      .map((a) => a.outerHTML.slice(0, 120)));
    expect(bare, path).toEqual([]);
  }
  await page.goto("/shop/rings");
  const card = page.getByTestId("product-card").first();
  await expect(card.getByRole("link")).toHaveCount(1);
  await expect(card.getByRole("link")).toHaveAccessibleName(/^Filament Ring/);
  expect(await card.locator("a").evaluateAll((all) => all.filter((a) => (a as HTMLElement).tabIndex >= 0).length)).toBe(1);
});
