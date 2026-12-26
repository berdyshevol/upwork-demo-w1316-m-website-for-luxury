import { test, expect, type Locator, type Page } from "@playwright/test";
import { parseRef, priceOf, PRODUCTS } from "../lib/catalog";
import { cartTotals, decodeCart, sizeNoteFor, suggestionFor } from "../lib/shop-state";
import { POLICY } from "../lib/site";

const drawer = (page: Page) => page.getByTestId("cart-drawer");
const lines = (at: Page | Locator) => at.getByTestId("cart-line");
const openBag = async (page: Page) => { await page.getByRole("button", { name: /^Open bag/ }).click(); await expect(drawer(page)).toBeVisible(); };
const gift = (note: string) => encodeURIComponent(JSON.stringify({ wrap: true, note }));
/** Starts from a bag, a wrist or a gift that is already saved. */
const start = (page: Page, baseURL: string | undefined, saved: Partial<Record<"cart" | "wrist" | "gift" | "order", string>>) =>
  page.context().addCookies(Object.entries(saved).map(([k, value]) => ({ name: `eleve-${k}`, value, url: baseURL! })));
const cookie = async (page: Page, name: string) => (await page.context().cookies()).find((c) => c.name === `eleve-${name}`)?.value;
const ready = (page: Page) => page.waitForLoadState("networkidle");
const NOTE = "Dear Mum, sixty summers and you still wear the sea better than anyone I know. We strung this one to your wrist, not a bead too many. Wear it in the garden, at the market and to dinner. Love, Anna, xxx";

test("rules: one honest suggestion, and a size note only for a likely slip", () => {
  // Free shipping is promised only when the lowest possible price is enough, whatever is chosen later.
  for (const p of PRODUCTS.filter((x) => x.soldOut !== true)) for (const wrist of [null, 42, 54]) {
    const cart = decodeCart(p.slug), s = suggestionFor(cart, wrist);
    if (!s) continue;
    expect(s.product.slug).not.toBe(p.slug);
    const { toFreeShipping } = cartTotals(cart), sizes = s.product.options.size;
    if (!s.freesShipping) continue;
    expect(toFreeShipping).toBeGreaterThan(0);
    const all = wrist === null && Array.isArray(sizes) ? sizes.map((size) => priceOf(s.product, { ...s.sel, size })) : [s.offer.price];
    for (const price of all) expect(price, `${p.slug} with ${s.product.slug}`).toBeGreaterThanOrEqual(toFreeShipping);
  }
  expect(suggestionFor(decodeCart("aurelia"), null)).toMatchObject({ product: { slug: "marisol" }, freesShipping: true });
  expect(suggestionFor(decodeCart("aurelia~silver"), null)).toMatchObject({ freesShipping: false }); // $96 missing, nothing reaches it for sure
  expect(suggestionFor(decodeCart("solenne*2"), null)).toMatchObject({ freesShipping: false }); // free already

  const note = (cart: string, wrist: number | null, isGift = false) => { const c = decodeCart(cart); return sizeNoteFor({ ...parseRef(c[0].ref)!, qty: c[0].qty }, c, wrist, isGift); };
  expect(note("aurelia~extended", 42)).toEqual({ ref: "aurelia~petite", label: "Petite", more: -6 });
  expect(note("aurelia", 56)).toMatchObject({ label: "Extended", more: 6 });
  expect(note("aurelia~extended", null)).toBeNull();
  expect(note("aurelia~extended", 42, true)).toBeNull();
  expect(note("aurelia~extended,aurelia", 42)).toBeNull();
  expect(note("aurelia~petite", 42)).toBeNull();
  expect(note("solenne~rose", 42)).toBeNull(); // rose is sold out in Petite
  expect(note("ivory-heishi", 56)).toBeNull(); // not made large enough
  expect(note("filament-ring", 42)).toBeNull();
});

test("bag: three pieces, the total and the button fit the first screen, without a panel", async ({ page, baseURL, isMobile }) => {
  test.skip(isMobile, "wide screens");
  await start(page, baseURL, { cart: "aurelia,marisol,celeste-lapis" });
  await page.goto("/cart");
  await expect(lines(page)).toHaveCount(3);
  for (const at of [lines(page).nth(2), page.getByTestId("cart-total"), page.getByRole("main").getByRole("link", { name: "Continue to demo checkout" })]) await expect(at).toBeInViewport({ ratio: 1 });
});

test("bag: as many strands as pieces, up to three on the page and two in the drawer", async ({ page, baseURL }) => {
  await start(page, baseURL, { cart: "aurelia,solenne*2,marisol*3,noir-onyx*10,cordelia-initial~M*2,marisol-choker,perla-drops,filament-ring" });
  await page.goto("/cart");
  const strands = async (at: Page | Locator) => { const out = []; for (const l of await lines(at).all()) out.push(await l.getByTestId("strands").locator("img").count()); return out; };
  expect(await strands(page)).toEqual([1, 2, 3, 3, 0, 0, 0, 0]);
  expect(await page.getByTestId("line-qty").allInnerTexts()).toEqual(["1", "2", "3", "10", "2", "1", "1", "1"]);
  for (const [n, file] of [[4, "cordelia-initial-yellow-m-"], [5, "marisol-choker-yellow-"], [6, "perla-drops-yellow-"], [7, "filament-ring-yellow-"]] as const)
    await expect(lines(page).nth(n).locator("img")).toHaveAttribute("src", new RegExp(`/card/${file}`));
  await expect(lines(page).nth(3)).toContainText("10 is the most per piece");
  await expect(lines(page).nth(3).getByRole("button", { name: /^One more/ })).toBeDisabled();
  await openBag(page);
  expect(await strands(drawer(page))).toEqual([1, 2, 2, 2, 0, 0, 0, 0]);
  expect(await drawer(page).getByTestId("line-qty").allInnerTexts()).toEqual(["1", "2", "3", "10", "2", "1", "1", "1"]);
  await expect(page.locator("main canvas")).toHaveCount(0);
});

test("bag: the plus button stays under the finger while strands are added", async ({ page, baseURL }) => {
  await start(page, baseURL, { cart: "aurelia,marisol,celeste-lapis~extended", wrist: "42" });
  for (const where of ["page", "drawer"]) {
    await page.goto("/cart");
    await ready(page);
    if (where === "drawer") { await openBag(page); await page.waitForTimeout(400); }
    for (const name of ["Marisol", "Celeste Lapis"]) {
      const plus = (where === "drawer" ? drawer(page) : page.getByRole("main")).getByRole("button", { name: `One more ${name}` });
      await plus.scrollIntoViewIfNeeded();
      const before = (await plus.boundingBox())!;
      for (let i = 0; i < 2; i++) await plus.click();
      await page.waitForTimeout(250);
      const after = (await plus.boundingBox())!;
      expect(Math.abs(after.y - before.y) + Math.abs(after.x - before.x), `${name} in the ${where}`).toBeLessThanOrEqual(2);
    }
    await page.context().clearCookies({ name: "eleve-cart" });
    await start(page, baseURL, { cart: "aurelia,marisol,celeste-lapis~extended" });
  }
});

test("drawer: what was just added comes first; opened from the header it keeps its order", async ({ page, baseURL }) => {
  await start(page, baseURL, { cart: "aurelia,marisol,celeste-lapis,noir-onyx,duet" });
  await page.goto("/product/solenne");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(drawer(page).getByTestId("just-added")).toHaveText("Just added");
  await expect(lines(drawer(page)).first()).toContainText("Solenne");
  await page.waitForTimeout(350);
  await expect(lines(drawer(page)).first()).toBeInViewport({ ratio: 1 });
  await expect(lines(drawer(page))).toHaveCount(6);
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await openBag(page);
  await expect(drawer(page).getByTestId("just-added")).toHaveCount(0);
  await expect(lines(drawer(page)).first()).toContainText("Aurelia");
  await expect(lines(drawer(page)).last()).toContainText("Solenne");
  await page.keyboard.press("Escape");
  await page.goto("/stacks/signature-five");
  await page.getByRole("button", { name: "Add all to bag" }).click();
  await expect(drawer(page).getByTestId("just-added")).toHaveText("Just added, 5 pieces");
});

test("remove and undo: the same place, the same quantity, and the focus is never lost", async ({ page, baseURL }) => {
  await start(page, baseURL, { cart: "aurelia,marisol*2,celeste-lapis" });
  await page.goto("/cart");
  await ready(page);
  const main = page.getByRole("main"), undo = page.getByRole("button", { name: /^Undo/ });
  await main.getByRole("button", { name: /^Remove Marisol/ }).focus();
  await page.keyboard.press("Enter");
  await expect(main.getByTestId("taken-out")).toContainText("Marisol taken out.");
  await expect(undo).toBeFocused();
  await expect(main.locator("ul > li").nth(1)).toHaveAttribute("data-testid", "taken-out");
  expect(await cookie(page, "cart")).not.toContain("marisol");
  await page.keyboard.press("Enter");
  await expect(main.getByRole("link", { name: "Marisol", exact: true })).toBeFocused();
  await expect(lines(main).nth(1)).toContainText("Marisol");
  await expect(lines(main).nth(1).getByTestId("line-qty")).toHaveText("2");
  await page.reload();
  await expect(lines(main).nth(1).getByTestId("line-total")).toHaveText("$168");
  await ready(page);
  // Only the latest one can come back, and it works for the last piece too.
  for (const name of ["Aurelia", "Marisol", "Celeste Lapis"]) await main.getByRole("button", { name: new RegExp(`^Remove ${name}`) }).click();
  await expect(page.getByText("Your bag is empty.")).toBeVisible();
  await expect(page.getByTestId("loose-end")).toBeVisible();
  await expect(undo).toHaveCount(1);
  await undo.click();
  await expect(lines(main)).toHaveCount(1);
  await expect(main.getByRole("link", { name: "Celeste Lapis", exact: true })).toBeFocused();
  // In the drawer
  await openBag(page);
  await drawer(page).getByRole("button", { name: /^Remove Celeste/ }).click();
  await expect(drawer(page).getByRole("button", { name: /^Undo/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(drawer(page).getByRole("link", { name: "Celeste Lapis", exact: true })).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("Celeste Lapis put back");
});

test("change: another size, metal or letter in place, and twins become one line", async ({ page, baseURL }) => {
  await start(page, baseURL, { cart: "aurelia~petite*3,cordelia-initial~M*2,aurelia*8", wrist: "56", gift: gift("") });
  await page.goto("/cart");
  await ready(page);
  const main = page.getByRole("main"), sheet = page.getByTestId("change-piece");
  await main.getByRole("button", { name: /^Change Cordelia Initial/ }).click();
  await expect(sheet.getByRole("radio", { name: /^Classic/ })).toBeChecked();
  await sheet.getByLabel("Which letter?").selectOption("Q");
  await sheet.getByText("Sterling silver", { exact: true }).click();
  await sheet.getByText("Extended", { exact: true }).click();
  await sheet.getByRole("button", { name: "Update, $70 each" }).click();
  await expect(lines(main).nth(1)).toContainText("Sterling silver, Letter Q, Extended");
  await expect(lines(main).nth(1).getByTestId("line-qty")).toHaveText("2");
  await expect(lines(main).nth(1).locator("img")).toHaveAttribute("src", /cordelia-initial-silver-q-/);
  await expect(main.getByRole("button", { name: /^Change Cordelia Initial/ })).toBeFocused();
  // Petite becomes Classic, which is there already: 3 and 8 make one line of 10.
  await main.getByRole("button", { name: /^Change Aurelia.*Petite/ }).click();
  await sheet.getByText("Classic", { exact: true }).click();
  await sheet.getByRole("button", { name: /^Update/ }).click();
  await expect(lines(main)).toHaveCount(2);
  await expect(lines(main).first().getByTestId("line-qty")).toHaveText("10");
  await expect(main.getByRole("button", { name: /^Change Aurelia/ })).toBeFocused();
  await expect(page.getByRole("status")).toContainText("already in your bag");
  expect(await cookie(page, "wrist")).toBe("56");
  await page.reload();
  expect(await main.getByTestId("line-qty").allInnerTexts()).toEqual(["10", "2"]);
  // Escape changes nothing, and what is sold out cannot be chosen.
  await page.context().clearCookies({ name: "eleve-cart" });
  await start(page, baseURL, { cart: "solenne~petite" });
  await page.goto("/cart");
  await ready(page);
  await main.getByRole("button", { name: /^Change Solenne/ }).click();
  await expect(sheet.getByRole("radio", { name: "Rose gold-filled" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(main.getByRole("button", { name: /^Change Solenne/ })).toBeFocused();
  expect(decodeURIComponent((await cookie(page, "cart"))!)).toBe("solenne~petite");
});

test("size note: one tap fixes a size that does not fit the saved wrist", async ({ page, baseURL }) => {
  await start(page, baseURL, { cart: "aurelia~extended,marisol~petite", wrist: "42" });
  await page.goto("/cart");
  await ready(page);
  await expect(page.getByTestId("size-note")).toHaveText("Your 5¼ in wrist takes Petite. Switch to Petite, $6 less");
  await page.getByRole("button", { name: "Switch to Petite, $6 less" }).click();
  await expect(page.getByTestId("size-note")).toHaveCount(0);
  await expect(lines(page).first()).toContainText("Petite");
  await expect(page.getByRole("button", { name: /^Change Aurelia/ })).toBeFocused();
  await expect(page.getByTestId("cart-subtotal")).toHaveText("$152");
});

test("shipping: the bead comes nearer, and at $150 exactly the cord is gone", async ({ page, baseURL }) => {
  await start(page, baseURL, { cart: "aurelia~extended" });
  await page.goto("/cart");
  await ready(page);
  const ship = page.getByTestId("free-shipping"), bead = page.getByTestId("cord").locator("img");
  await expect(ship).toHaveText("Shipping is $8. Add $76 more and it is free.");
  await expect(bead).toHaveAttribute("src", /yellow/);
  const x = (await bead.boundingBox())!.x;
  await page.context().clearCookies({ name: "eleve-cart" });
  await start(page, baseURL, { cart: "aurelia~extended,aurelia" });
  await page.reload();
  await expect(ship).toHaveText("Shipping is $8. Add $8 more and it is free.");
  expect((await bead.boundingBox())!.x).toBeGreaterThan(x);
  await page.context().clearCookies({ name: "eleve-cart" });
  await start(page, baseURL, { cart: "aurelia~extended,filament-ring,ivory-heishi" }); // 74 + 44 + 42 = 160
  await page.reload();
  await expect(ship).toHaveText("Standard shipping is free on this order.");
  await expect(page.getByTestId("cord")).toHaveCount(0);
  const at150 = decodeCart("aurelia~extended,cordelia-initial"); // 74 + 76
  expect(cartTotals(at150)).toMatchObject({ subtotal: 150, delivery: 0, toFreeShipping: 0 });
  await page.context().clearCookies({ name: "eleve-cart" });
  await start(page, baseURL, { cart: "aurelia~extended,cordelia-initial" });
  await page.reload();
  await expect(page.getByTestId("cart-total")).toHaveText("$150");
  await expect(page.getByTestId("cord")).toHaveCount(0);
});

test("suggestion: asks for a size when none is saved, and the new line gets the focus", async ({ page, baseURL }) => {
  await start(page, baseURL, { cart: "aurelia" });
  await page.goto("/cart");
  await ready(page);
  const idea = page.getByRole("main").getByTestId("suggestion");
  await expect(idea).toContainText("from $84, makes shipping free");
  await idea.getByRole("button", { name: "Quick add Marisol" }).click();
  expect(await cookie(page, "cart")).toBe("aurelia");
  await page.getByTestId("quick-add").getByText("Generous", { exact: true }).click();
  await page.getByTestId("quick-add").getByRole("button", { name: /^Add to bag/ }).click();
  await expect(lines(page).nth(1)).toContainText("Generous");
  await expect(page.getByRole("main").getByRole("link", { name: "Marisol", exact: true })).toBeFocused();
  await expect(drawer(page)).toBeHidden();
  // In the drawer, with the wrist that was just saved: one press, and it leads the list.
  await openBag(page);
  const next = drawer(page).getByTestId("suggestion");
  test.skip(!(await next.isVisible()), "a very low screen hides it");
  const name = await next.getByRole("link").innerText();
  await next.getByRole("button", { name: /in Generous$/ }).click();
  await expect(drawer(page).getByTestId("just-added")).toBeVisible();
  await expect(lines(drawer(page)).first()).toContainText(name);
  await expect(drawer(page).getByRole("link", { name, exact: true }).first()).toBeFocused();
  await expect(next).toHaveCount(0); // three lines are enough
});

test("gift card: 200 characters fit, and come back word for word", async ({ page, baseURL, isMobile }) => {
  expect(NOTE).toHaveLength(200);
  await start(page, baseURL, { cart: "marisol" });
  await page.goto("/cart");
  await ready(page);
  await page.getByRole("checkbox", { name: "This is a gift" }).check();
  const field = page.getByLabel("Message on the card (optional)");
  await field.fill("Hello");
  await expect(page.locator("#gift-left")).toHaveCount(0);
  const card = (await field.boundingBox())!;
  expect(card.width / card.height).toBeCloseTo(1.5, 1);
  await field.fill(NOTE.slice(0, 188));
  await expect(page.locator("#gift-left")).toHaveText("12 characters left");
  await field.fill(NOTE);
  for (const width of isMobile ? [320, 390] : [1440, 1024, 768]) {
    await page.setViewportSize({ width, height: 800 });
    const { scroll, client, card, size } = await field.evaluate((e) => ({ scroll: e.scrollHeight, client: e.clientHeight, card: e.parentElement!.clientHeight, size: parseFloat(getComputedStyle(e).fontSize) }));
    expect(scroll, `${width}`).toBeLessThanOrEqual(client);
    expect(client, `${width}`).toBeLessThanOrEqual(card); // the card has grown with the words
    expect(size).toBeGreaterThanOrEqual(16);
  }
  const lined = `Dear Léa,\n\n  100% yours & "always"\nAnna`;
  await field.fill(lined);
  await page.reload();
  await expect(field).toHaveValue(lined);
  await page.goto("/checkout");
  expect(await page.getByTestId("card-note").textContent()).toBe(lined);
  await page.getByRole("link", { name: "Edit the gift card" }).click();
  await expect(page).toHaveURL(/\/cart#gift$/);
  await expect(field).toBeInViewport();
  await page.goto("/checkout");
  await ready(page);
  await page.getByRole("button", { name: "Place demo order" }).click();
  await expect(page).toHaveURL(/\/checkout\/complete$/);
  expect(await page.getByTestId("card-note").textContent()).toBe(lined);
  await expect(page.getByTestId("strands")).toHaveCount(1);
  await page.reload();
  expect(await page.getByTestId("card-note").textContent()).toBe(lined);
});

test("phone: a checkout button is on screen wherever the page is scrolled", async ({ page, baseURL, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await start(page, baseURL, { cart: "aurelia,marisol*3,celeste-lapis", gift: gift("For you") });
  for (const [path, name] of [["/cart", /demo checkout$/i], ["/checkout", "Place demo order"]] as const) {
    await page.goto(path);
    await ready(page);
    const buttons = page.getByRole("main").getByRole(path === "/cart" ? "link" : "button", { name });
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y <= end + 200; y += 200) {
      await page.evaluate((v) => scrollTo(0, v), y);
      await expect(async () => {
        const seen = await buttons.evaluateAll((all) => all.filter((b) => { const r = b.getBoundingClientRect(); return getComputedStyle(b).visibility === "visible" && r.top >= 56 && r.bottom <= innerHeight + 1; }).length);
        expect(seen, `${path} at ${y}`).toBeGreaterThan(0);
      }).toPass({ timeout: 2000 });
    }
    // At the very end the footer is clear of the bar.
    const [foot, bar] = await page.evaluate(() => [document.querySelector("footer")!.getBoundingClientRect().bottom, document.querySelector("[data-checkout-bar]")!.getBoundingClientRect().top]);
    expect(foot).toBeLessThanOrEqual(bar + 1);
  }
  await page.goto("/cart");
  await ready(page);
  await expect(page.getByTestId("checkout-bar")).toBeVisible();
  await page.getByLabel("Message on the card (optional)").focus();
  await expect(page.getByTestId("checkout-bar")).toBeHidden();
});

test("checkout: one button, no field to type in, and delivery times that agree with every page", async ({ page, baseURL }) => {
  await start(page, baseURL, { cart: "aurelia" });
  await page.goto("/checkout");
  const main = page.getByRole("main");
  await expect(main.locator("textarea, iframe, input:not([type=radio])")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Place demo order" })).toHaveCount(1);
  await expect(page.getByTestId("place-bar")).toContainText("Nothing is charged");
  await expect(main.getByText("Not marked as a gift.")).toBeVisible();
  await expect(main.getByRole("radio", { name: "Standard, 7 to 11 business days $8" })).toBeChecked();
  await expect(main.getByRole("radio", { name: "Express, 4 to 7 business days $22" })).toBeVisible();
  const num = (s: string) => s.match(/\d+/g)!.map(Number), [from, to] = num(POLICY.dispatch);
  for (const m of POLICY.shipping) expect(num(m.total)).toEqual([from + num(m.detail)[0], to + num(m.detail)[1]]);
  await page.goto("/shipping");
  await expect(main).toContainText("3 to 5 business days");
  await expect(main).toContainText("4 to 6 business days after dispatch");
  await expect(main).toContainText("1 to 2 business days after dispatch");
});

test("no sideways scroll on any of these pages, from 320 to 2560 px", async ({ page, baseURL, isMobile }) => {
  test.skip(isMobile, "the widths are set here");
  const cart = "aurelia~extended,cordelia-initial~M,marisol*3,sable-tigers-eye~extended,marisol-choker";
  const order = encodeURIComponent(JSON.stringify({ id: "DEMO-TEST1", cart, shipping: "standard", gift: { wrap: true, note: "w".repeat(200) } }));
  for (const full of [false, true]) {
    if (full) await start(page, baseURL, { cart: "aurelia~extended,cordelia-initial~M", order, gift: gift("w".repeat(200)), wrist: "42" });
    for (const path of full ? ["/cart", "/checkout", "/checkout/complete"] : ["/cart", "/checkout"]) {
      await page.goto(path);
      for (const width of [320, 360, 390, 768, 1024, 1440, 2560]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} ${width} ${full}`).toBeLessThanOrEqual(0);
      }
    }
  }
});

test("every control is at least 44 px, and pictures stay light", async ({ browser, baseURL, isMobile }) => {
  const context = await browser.newContext({ baseURL, viewport: isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await start(page, baseURL, { cart: "aurelia~extended,marisol*3,celeste-lapis", wrist: "42" });
  const loads: Promise<number>[] = [];
  page.on("response", (r) => { if (/\/renders\/(line|card)\//.test(r.url())) loads.push(r.body().then((b) => b.length)); });
  await page.goto("/cart");
  await ready(page);
  const bytes = (await Promise.all(loads)).reduce((n, b) => n + b, 0);
  expect(bytes).toBeGreaterThan(0);
  if (isMobile) expect(bytes).toBeLessThan(150 * 1024);
  const small = async (root: Locator) => root.locator("button, a, label:has(input)").evaluateAll((all) => all.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 43.5 || r.width < 43.5); }).map((e) => `${e.textContent} ${e.getBoundingClientRect().height}`));
  expect(await small(page.getByRole("main"))).toEqual([]);
  await openBag(page);
  expect(await small(drawer(page))).toEqual([]);
  await context.close();
});

test("a new strand slides in once; with reduced motion nothing moves", async ({ browser, baseURL }) => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    const context = await browser.newContext({ baseURL, reducedMotion }), page = await context.newPage();
    await start(page, baseURL, { cart: "marisol" });
    await page.goto("/cart");
    await ready(page);
    await expect(page.locator("[data-live]")).toHaveCount(1);
    const ran = await page.evaluate(async () => {
      const seen: { moved: string; ms: number }[] = [];
      document.addEventListener("transitionrun", (e) => { if ((e.target as Element).matches(".strand")) seen.push({ moved: e.propertyName, ms: parseFloat(getComputedStyle(e.target as Element).transitionDuration) }); });
      document.querySelector<HTMLElement>("[aria-label^='One more Marisol']")!.click();
      await new Promise((r) => setTimeout(r, 400));
      return seen;
    });
    if (reducedMotion === "reduce") for (const t of ran) expect(t.ms).toBeLessThan(0.001);
    else expect(ran).toEqual([{ moved: "translate", ms: 0.18 }, { moved: "opacity", ms: 0.18 }]);
    await context.close();
  }
});

