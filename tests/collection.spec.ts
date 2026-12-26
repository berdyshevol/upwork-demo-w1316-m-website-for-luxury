import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { test, expect, type Page } from "@playwright/test";
import { BEADS, BEAD_IDS, type BeadId } from "../lib/beads";
import { CATEGORIES, CATEGORY_IDS, getProduct, PRODUCTS, type Product } from "../lib/catalog";
import { isSmall, sectionsOf, shopLinks } from "../lib/collection";
import { applyQuery, EMPTY, facetCounts, parseQuery, queryString, type Query } from "../lib/filters";

const names = (page: Page) => page.getByTestId("product-card").getByTestId("product-name").allInnerTexts();
const cards = (page: Page) => page.getByTestId("product-card");
const cardOf = (page: Page, name: string) => cards(page).filter({ has: page.getByTestId("product-name").getByText(name, { exact: true }) });
const prices = async (page: Page) => (await page.getByTestId("product-price").allInnerTexts()).map((t) => Number(t.replace("$", "")));
const tray = (page: Page) => page.getByTestId("bead-tray");
const bead = (page: Page, id: BeadId) => tray(page).locator("label", { has: page.locator(`img[src$="/bead/${id}.webp"]`) }).getByRole("checkbox");
const drawer = (page: Page) => page.getByTestId("cart-drawer");
const bar = (page: Page) => page.getByTestId("bag-bar");
const count = (page: Page) => page.getByTestId("result-count");
const panelButton = (page: Page) => page.getByRole("button", { name: /^Sort and filter/ });
const quickAdd = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^Quick add ${name}`) });
const saveWrist = (page: Page, baseURL: string | undefined, value: number) => page.context().addCookies([{ name: "eleve-wrist", value: String(value), url: baseURL! }]);
const wristCookie = async (page: Page) => (await page.context().cookies()).find((c) => c.name === "eleve-wrist")?.value;
const ask = (address: string): Query => parseQuery(new URLSearchParams(address));
/** Ready to listen: the count line is there from the server, its scroll handling only once the page runs. */
const open = async (page: Page, address: string) => {
  await page.goto(address);
  await page.waitForFunction(() => { const el = document.querySelector("[data-count-line]"); return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps")); });
};

test("counts: the shop, a category, a metal, and a metal with a stone", async ({ page }) => {
  for (const [address, n] of [["/shop", 19], ["/shop/bracelets", 14], ["/shop?metal=silver", 12], ["/shop?metal=rose", 5]] as const) {
    await page.goto(address);
    await expect(cards(page), address).toHaveCount(n);
    await expect(count(page)).toContainText(`${n} pieces`);
  }
  await page.goto("/shop?metal=silver&stone=lapis");
  await expect(cards(page)).toHaveCount(1);
  await expect(count(page)).toHaveText("1 piece with silver and lapis");
  await expect(page.getByTestId("product-name")).toHaveText("Celeste Lapis");
  await expect(page.getByTestId("product-material")).toHaveText("4mm lapis lazuli & sterling silver");
  await expect(page.getByTestId("product-image").locator("img")).toHaveAttribute("srcset", /celeste-lapis-silver/);
  await expect(cards(page).getByRole("link").first()).toHaveAttribute("href", "/product/celeste-lapis?finish=silver");
});

test("links from before the tray still work, and the next change writes the new form", async ({ page }) => {
  await open(page, "/shop?colour=silver&material=pearl");
  expect(await names(page)).toEqual(["Marisol", "Marisol Choker", "Perla Drops"]);
  for (const src of await page.getByTestId("product-image").locator("img").evaluateAll((a) => a.map((i) => (i as HTMLImageElement).srcset))) expect(src).toContain("-silver-");
  await page.goto("/shop?type=bracelets&colour=blue,green&size=petite");
  expect(await names(page)).toEqual(["Celeste Lapis", "Verde Aventurine"]);
  await open(page, "/shop?material=stone");
  await expect(cards(page)).toHaveCount(7);
  await bead(page, "garnet").uncheck({ force: true });
  await expect(cards(page)).toHaveCount(6);
  await expect(page).toHaveURL(/\/shop\?stone=moonstone,rose-quartz,aventurine,lapis,tigers-eye,onyx$/);

  expect(ask("material=gold").chosen).toEqual({ metal: ["yellow", "rose"] });
  expect(ask("material=gold&colour=rose").chosen).toEqual({ metal: ["rose"] });
  expect(ask("material=clay,pearl").chosen).toEqual({ stone: ["pearl", "grey-pearl", "clay"] });
  expect(ask("material=wood&colour=nope&size=huge&sort=1").chosen).toEqual({});
  expect(queryString(ask("material=silver&sort=price-asc&q=a%20b"))).toBe("?q=a%20b&metal=silver&sort=price-asc");
  expect(queryString(ask("for=gift&price=50-75"))).toBe("?for=gift&price=50-75");
});

test("sorting by price follows the price on the card, for any wrist and metal", async ({ page, baseURL }) => {
  for (const wrist of [0, 42, 56]) {
    if (wrist) await saveWrist(page, baseURL, wrist);
    for (const address of ["/shop?sort=price-asc", "/shop?metal=silver&sort=price-asc"]) {
      await page.goto(address);
      const seen = await prices(page);
      expect(seen.length).toBeGreaterThan(10);
      expect(seen, `${address} ${wrist}`).toEqual([...seen].sort((a, b) => a - b));
      if (wrist || address.includes("metal")) continue;
      const order = await names(page);
      expect([order[0], seen[0], order.at(-1)]).toEqual(["Ivory Heishi", 42, "Ombrine"]);
    }
  }
  await page.goto("/shop?sort=price-desc");
  const seen = await prices(page);
  expect(seen).toEqual([...seen].sort((a, b) => b - a));
  expect((await names(page)).at(-1)).toBe("Ombrine");
});

test("the price filter means the price on the card", async ({ page, baseURL }) => {
  const bands = { "under-50": [0, 50], "50-75": [50, 75], "75-100": [75, 100], "over-100": [100, Infinity] };
  for (const wrist of [0, 56]) {
    if (wrist) await saveWrist(page, baseURL, wrist);
    for (const [id, [min, max]] of Object.entries(bands)) {
      await page.goto(`/shop?price=${id}`);
      const seen = await prices(page);
      expect(seen.length, `${id} ${wrist}`).toBeGreaterThan(0);
      for (const n of seen) { expect(n, id).toBeGreaterThanOrEqual(min); expect(n, id).toBeLessThan(max); }
      if (!wrist && id === "50-75") for (const name of ["Verde Aventurine", "Cordelia Initial"]) await expect(cardOf(page, name)).toHaveCount(0);
    }
  }
});

test("every number beside a filter is what pressing it alone would show", () => {
  for (const saved of [null, 42, 56])
    for (const address of ["", "metal=silver", "stone=pearl,lapis&price=75-100", "size=petite&metal=rose", "q=gold&price=50-75", "for=gift&bead=fine"]) {
      const query = ask(address);
      for (const f of facetCounts(PRODUCTS, query, saved))
        for (const v of f.values) expect(applyQuery(PRODUCTS, ask(queryString({ ...query, chosen: { ...query.chosen, [f.id]: [v.id] } }).slice(1)), saved), `${address} ${f.id} ${v.id}`).toHaveLength(v.count);
    }
  // A size counts only where it can be bought: rose Solenne has no Petite in stock, Ombrine has nothing.
  const petite = applyQuery(PRODUCTS, ask("metal=rose&size=petite"), null).map((p) => p.slug);
  expect(petite).toEqual(["aurelia", "rose-quartz", "grenat"]);
  // With a metal chosen, pieces made of nothing else lead.
  expect(applyQuery(PRODUCTS, ask("metal=silver"), null).slice(0, 3).map((p) => p.slug)).toEqual(["aurelia", "solenne", "cordelia-initial"]);
});

test("a size in the address is shown, added and linked, and leaves the saved wrist alone", async ({ page, baseURL }) => {
  await saveWrist(page, baseURL, 56);
  await open(page, "/shop?size=petite");
  await expect(page.getByTestId("count-line")).toContainText("Showing Petite");
  await quickAdd(page, "Aurelia in Petite").click();
  await bar(page).getByRole("button", { name: /^View bag/ }).click();
  await expect(drawer(page).getByTestId("cart-line")).toContainText("Petite");
  expect(await wristCookie(page)).toBe("56");
  await page.goto("/shop?size=classic"); // the usual size is not written in product links, unless it is asked for here
  await expect(cardOf(page, "Aurelia").getByRole("link").first()).toHaveAttribute("href", "/product/aurelia?size=classic");
  await page.goto("/shop?size=petite");
  await cardOf(page, "Aurelia").getByRole("link").first().click();
  await expect(page.getByTestId("reading")).toContainText("Petite");
  expect(await wristCookie(page)).toBe("56");
  await open(page, "/shop?size=petite");
  await page.getByRole("button", { name: "Use my size" }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await expect(page.getByTestId("count-line")).toContainText(/priced for your 7 in wrist/);
});

test("tray: works by keyboard, says the real material, and only offers what gives something", async ({ page }) => {
  await open(page, "/shop/bracelets");
  const all = tray(page).getByRole("checkbox");
  await expect(all).toHaveCount(BEAD_IDS.length);
  expect(await tray(page).locator("label").allInnerTexts()).toEqual(BEAD_IDS.map((id) => BEADS[id].name));
  for (const id of BEAD_IDS) expect((await bead(page, id).getAttribute("aria-label"))!.toLowerCase()).toContain(BEADS[id].label);
  await expect(page.getByRole("checkbox", { name: "Gold, 14k gold-filled" })).toHaveCount(1);
  for (const legend of ["Metal", "Pearl and stone"]) await expect(tray(page).getByRole("group", { name: legend })).toHaveCount(1);

  await bead(page, "yellow").focus();
  for (let i = 1; i < BEAD_IDS.length; i++) { await page.keyboard.press("Tab"); await expect(bead(page, BEAD_IDS[i])).toBeFocused(); }
  await bead(page, "silver").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab"); // so the browser knows the keyboard is in use
  await expect(bead(page, "silver")).toBeFocused();
  expect(await bead(page, "silver").evaluate((el) => getComputedStyle(el.closest("label")!).outlineStyle)).toBe("solid");
  await page.keyboard.press("Space");
  await expect(cards(page)).toHaveCount(7);
  await expect(page).toHaveURL(/\/shop\/bracelets\?metal=silver$/);
  await expect(count(page)).toHaveText("7 pieces with silver");
  await expect(bead(page, "garnet")).toBeDisabled();
  await page.keyboard.press("Tab"); // skips to the next bead that leads somewhere
  await expect(bead(page, "pearl")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(count(page)).toContainText("1 piece with silver and pearl");
  await expect(bead(page, "yellow")).toBeEnabled();
  await page.getByTestId("count-line").getByRole("button", { name: "Clear" }).click();
  await expect(cards(page)).toHaveCount(14);
  await expect(page).toHaveURL(/\/shop\/bracelets$/);
});

test("bead pictures: a clear border, small files, one for every bead", async () => {
  const require = createRequire(__filename), sharp = createRequire(require.resolve("next/package.json"))("sharp");
  for (const id of BEAD_IDS) {
    const file = path.join(__dirname, `../public/renders/bead/${id}.webp`);
    expect(fs.statSync(file).size, id).toBeLessThan(12 * 1024);
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info;
    expect([w, h]).toEqual([192, 192]);
    let edge = 0;
    for (let i = 0; i < w; i++) for (const at of [i, (h - 1) * w + i, i * w, i * w + w - 1]) edge = Math.max(edge, data[at * 4 + 3]);
    expect(edge, id).toBeLessThanOrEqual(2);
  }
});

test("first screen: the tray, a full row that can be bought, and the start of the next", async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
  await open(page, "/shop/bracelets");
  const at = async (el: ReturnType<Page["locator"]>) => (await el.boundingBox())!, across = isMobile ? 2 : 3, floor = isMobile ? 844 : 900;
  for (let i = 0; i < across; i++) { const b = await at(quickAdd(page, "").nth(i)); expect(b.y + b.height).toBeLessThan(floor - 20); }
  expect((await at(cards(page).nth(across - 1))).y).toBe((await at(cards(page).first())).y);
  expect((await at(cards(page).nth(across))).y).toBeLessThan(floor - (isMobile ? 60 : 50));
  const beads = await tray(page).locator("label").evaluateAll((a) => a.map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, w: r.width, h: r.height }; }));
  beads.forEach((b, i) => { expect(b.w).toBeGreaterThanOrEqual(44); expect(b.h).toBeGreaterThanOrEqual(isMobile ? 68 : 72); if (i) expect(b.left).toBeGreaterThanOrEqual(beads[i - 1].right + 8); });
  if (isMobile) { expect(beads.some((b) => b.left < 390 && b.right > 390)).toBe(true); expect(beads.at(-1)!.left).toBeGreaterThan(390); }
  else expect(beads.at(-1)!.right).toBeLessThanOrEqual(1440 - 72 + 1);
  // A bead that a link has chosen is brought into the row, and the page does not move.
  if (isMobile) {
    await open(page, "/shop?stone=onyx");
    const box = await at(bead(page, "onyx").locator(".."));
    expect(box.x).toBeGreaterThan(0);
    expect(box.x + box.width).toBeLessThan(390);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }
});

test("the count line stays on one line at 360 px, whatever is chosen", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const wrist of [0, 47]) {
    if (wrist) await saveWrist(page, baseURL, wrist);
    for (const address of ["/shop/bracelets", "/shop?metal=silver", "/shop?stone=garnet&price=75-100", "/shop?size=petite&price=50-75", "/shop?for=gift", "/shop?for=gift&price=50-75", "/shop?q=pearl", "/shop/rings"]) {
      await open(page, address);
      for (const y of [0, 420]) {
        await page.evaluate((y) => scrollTo(0, y), y);
        await page.waitForTimeout(60);
        const seen = await page.getByTestId("count-line").evaluate((el) => {
          const parts = [...el.querySelectorAll<HTMLElement>("p, button")].filter((x) => x.offsetParent && x.getBoundingClientRect().width > 2).map((x) => x.getBoundingClientRect());
          return { height: el.getBoundingClientRect().height, over: el.scrollWidth - el.clientWidth, clash: parts.some((a, i) => parts.some((b, j) => j > i && a.right > b.left + 1 && b.right > a.left + 1)) };
        });
        expect(seen, `${address} ${wrist} ${y}`).toEqual({ height: 44, over: 0, clash: false });
      }
    }
  }
  await open(page, "/shop/bracelets");
  await expect(count(page)).toContainText("14 pieces, your size", { useInnerText: true });
});

test("shop cards: nothing on the picture, and every target is 44 px high", async ({ page, baseURL }) => {
  for (const wrist of [0, 40, 56]) {
    if (wrist) await saveWrist(page, baseURL, wrist);
    await page.goto("/shop");
    const bad = await cards(page).evaluateAll((all) => all.flatMap((card) => {
      const pic = card.querySelector("[data-testid=product-image]")!.getBoundingClientRect(), name = card.querySelector("h3")!.textContent, out: string[] = [], tops = new Set<number>();
      for (const el of card.querySelectorAll<HTMLElement>("button, fieldset label, article > div a")) {
        if (!el.offsetParent) continue;
        const r = el.getBoundingClientRect();
        if (r.height < 44) out.push(`${name}: ${el.textContent || el.ariaLabel} is ${r.height} px high`);
        if (r.top < pic.bottom - 0.5) out.push(`${name}: ${el.textContent || el.ariaLabel} is on the picture`);
        if (r.right > card.getBoundingClientRect().right + 6) out.push(`${name}: ${el.textContent || el.ariaLabel} sticks out`);
        tops.add(Math.round(r.top));
      }
      if (tops.size > 1) out.push(`${name}: the last row is broken in two`);
      return out;
    }));
    expect(bad, String(wrist)).toEqual([]);
  }
});

test("a saved wrist is said once, and cards speak only of exceptions", async ({ page, baseURL }) => {
  await saveWrist(page, baseURL, 42);
  await open(page, "/shop/bracelets");
  await expect(page.getByTestId("count-line")).toContainText(/5¼ in wrist|your size/);
  await expect(cards(page).getByText("Your size")).toHaveCount(0);
  await expect(cardOf(page, "Noir Onyx").getByTestId("card-size")).toHaveText("Classic, a loose fit");
  await expect(page.getByTestId("card-size")).toHaveCount(1);
  await saveWrist(page, baseURL, 56);
  await page.reload();
  await expect(cardOf(page, "Aurelia").getByTestId("product-price")).toHaveText("$74");
  await expect(cardOf(page, "Ivory Heishi").getByTestId("card-size")).toHaveText("Not made in Extended");
  await expect(cardOf(page, "Ivory Heishi").getByRole("link", { name: "See sizes of Ivory Heishi" })).toHaveText("See sizes");
  await expect(quickAdd(page, "Ivory Heishi")).toHaveCount(0);
});

test("the wrist can be set from the count line", async ({ page }) => {
  await open(page, "/shop/bracelets");
  await page.getByRole("button", { name: "Set your wrist" }).click();
  const dialog = page.getByRole("dialog", { name: "Your wrist" });
  await dialog.getByTestId("wrist").fill("56");
  await expect(dialog.getByTestId("dialog-size")).toHaveText("7 in wrist: Extended");
  await dialog.getByRole("button", { name: "Save my wrist" }).click();
  await expect(cardOf(page, "Aurelia").getByTestId("product-price")).toHaveText("$74");
  expect(await wristCookie(page)).toBe("56");
  await expect(page.getByRole("button", { name: "Change your wrist size, now 7 in" })).toBeVisible();
});

test("quick add never guesses: size, letter, length and ring size start open", async ({ page }) => {
  await open(page, "/shop");
  const dialog = page.getByTestId("quick-add");
  for (const [name, button] of [["Marisol", "Choose a size"], ["Cordelia Initial", "Choose a letter"], ["Aurelia Necklace", "Choose a length"], ["Filament Ring", "Choose a ring size"]]) {
    await quickAdd(page, name).first().click();
    await expect(dialog.getByRole("heading", { name })).toBeVisible();
    await expect(dialog.getByRole("button", { name: button })).toBeDisabled();
    await expect(dialog.locator("input:checked")).toHaveCount(0);
    await expect(dialog.getByText("Yellow gold-filled")).toHaveCount(0); // the card has already settled the metal
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(quickAdd(page, name).first()).toBeFocused();
  }
  await quickAdd(page, "Marisol").first().click();
  await expect(dialog.locator("label").nth(1)).toHaveText("Classicwrist 5.5 to 6 in$84");
  await expect(dialog).toContainText("We will use this size for your next pieces.");
  await page.keyboard.press("Escape");
  await quickAdd(page, "Perla Drops").click();
  await expect(page.getByTestId("cart-count")).toHaveText("1");
  await expect(dialog).toBeHidden();
});

test("the first size is remembered, and three bracelets in a row never open the bag", async ({ page }) => {
  await open(page, "/shop/bracelets");
  await expect(bar(page)).toHaveCount(0);
  await quickAdd(page, "Marisol").click();
  await page.getByTestId("quick-add").getByText("Generous", { exact: true }).click();
  await page.getByRole("button", { name: "Add to bag, $84" }).click();
  await expect.poll(() => wristCookie(page)).toBe("50");
  const bag = async (n: number, sum: number) => {
    await expect(page.getByTestId("cart-count")).toHaveText(String(n));
    await expect(bar(page).getByRole("button", { name: /^View bag/ })).toHaveText(`View bag, ${n} ${n === 1 ? "piece" : "pieces"}, $${sum}`);
    await expect(drawer(page)).toBeHidden();
  };
  await bag(1, 84);
  await expect(bar(page)).toContainText("Marisol, Generous");
  await quickAdd(page, "Aurelia in Generous").click();
  await bag(2, 152);
  await quickAdd(page, "Rosé Quartz in Generous").click();
  await bag(3, 214);
  await page.reload();
  await expect(page.getByTestId("cart-count")).toHaveText("3");
  await expect(bar(page)).toHaveCount(0);
  await page.goto("/cart");
  await expect(page.getByTestId("cart-subtotal")).toHaveText("$214");
});

test("in bag: said for that metal and size only, opens the bag, and undo takes off just the last one", async ({ page, baseURL }) => {
  await saveWrist(page, baseURL, 48);
  await open(page, "/shop/bracelets");
  const card = cardOf(page, "Aurelia"), held = card.getByRole("button", { name: /^In bag: Aurelia, Classic/ });
  await quickAdd(page, "Aurelia in Classic").click();
  await expect(held).toHaveText("In bag");
  await expect(held).toBeFocused();
  await held.click();
  await expect(drawer(page)).toBeVisible();
  await expect(drawer(page).getByTestId("line-qty")).toHaveText("1");
  await page.keyboard.press("Escape");
  await card.getByRole("radio", { name: "sterling silver" }).check({ force: true });
  await expect(held).toHaveCount(0);
  await quickAdd(page, "Aurelia in Classic").click();
  await expect(bar(page)).toContainText("$122");
  await bar(page).getByRole("button", { name: /^Undo/ }).click();
  await expect(bar(page)).toContainText("Aurelia taken out");
  await expect(quickAdd(page, "Aurelia in Classic")).toBeFocused();
  await expect(page.getByTestId("cart-count")).toHaveText("1");
  await card.getByRole("radio", { name: "14k gold-filled" }).check({ force: true });
  await expect(held).toHaveText("In bag"); // the first one stayed
  // A piece that asks a question goes back to "Add", so another letter can follow
  await quickAdd(page, "Cordelia Initial").click();
  await page.getByLabel("Which letter?").selectOption("M");
  await page.getByRole("button", { name: "Add to bag, $76" }).click();
  await expect(quickAdd(page, "Cordelia Initial")).toHaveText("Add");
  await expect(bar(page)).toContainText("Cordelia Initial, Classic");
});

test("the bag bar covers nothing: not the footer, not the last row, not what has the focus", async ({ page, baseURL, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 390, height: 844 });
  await saveWrist(page, baseURL, 48);
  await open(page, "/shop/bracelets");
  await quickAdd(page, "Aurelia").click();
  const top = (await bar(page).boundingBox())!.y;
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect.poll(async () => { const f = (await page.locator("footer").boundingBox())!; return Math.round(f.y + f.height); }).toBeLessThanOrEqual(Math.ceil(top) + 1);
  await page.evaluate(() => scrollTo(0, 0));
  await quickAdd(page, "Marisol").focus();
  for (let i = 0; i < 34; i++) {
    await page.keyboard.press("Tab");
    const r = await page.evaluate(() => { const el = document.activeElement!, b = (el.matches("input") ? el.closest("label")! : el).getBoundingClientRect(); return { y: b.top, end: b.bottom, h: b.height, name: el.ariaLabel || el.textContent }; });
    if (r.h < 200) { expect(r.end, r.name!).toBeLessThanOrEqual(top + 1); expect(r.y, r.name!).toBeGreaterThanOrEqual(isMobile ? 56 : 64); }
  }
});

test("other pages still open the bag after an add", async ({ page, baseURL }) => {
  await saveWrist(page, baseURL, 48);
  await page.goto("/product/filament-ring");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(drawer(page)).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
  await page.context().addCookies([{ name: "eleve-wishlist", value: encodeURIComponent('["aurelia"]'), url: baseURL! }]);
  await page.goto("/wishlist");
  await page.getByRole("button", { name: /^Quick add Aurelia/ }).click();
  await expect(drawer(page)).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
});

test("sort and filter: in the page on a desktop, a sheet on a phone, always with the true count", async ({ page, isMobile }) => {
  await open(page, "/shop/bracelets");
  await panelButton(page).click();
  if (isMobile) {
    const sheet = page.getByRole("dialog", { name: "Sort and filter" });
    const box = (await sheet.boundingBox())!, view = page.viewportSize()!;
    expect(box.height).toBeLessThanOrEqual(view.height * 0.86);
    await sheet.getByRole("radio", { name: "Price, low to high" }).check();
    await sheet.getByRole("checkbox", { name: /^Fine/ }).check();
    for (const h of await sheet.locator("label").evaluateAll((a) => a.map((l) => l.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(48);
    await sheet.getByRole("button", { name: "View 2 pieces" }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Sort and filter (1)" })).toBeVisible();
    await expect(cards(page)).toHaveCount(2);
    await panelButton(page).click();
    await sheet.getByRole("button", { name: "Clear all" }).click();
    await sheet.getByRole("button", { name: "View 14 pieces" }).click();
  } else {
    const region = page.getByRole("region", { name: "Sort and filter" });
    await expect(region).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(panelButton(page)).toHaveAttribute("aria-expanded", "true");
    const before = (await cards(page).first().boundingBox())!.y, end = (await region.boundingBox())!;
    expect(before).toBeGreaterThanOrEqual(end.y + end.height);
    await region.getByRole("checkbox", { name: /^Fine/ }).check();
    await expect(cards(page)).toHaveCount(2);
    await region.getByRole("checkbox", { name: /^Silver/ }).check(); // the same choice as in the tray
    await expect(bead(page, "silver")).toBeChecked();
    await region.getByRole("radio", { name: "Price, high to low" }).check();
    await expect(page).toHaveURL(/metal=silver&bead=fine&sort=price-desc/);
    await page.keyboard.press("Escape");
    await expect(region).toBeHidden();
    await expect(panelButton(page)).toBeFocused();
    // Opened from the stuck line, the page first goes back to where the line belongs
    await page.goto("/shop/bracelets");
    await page.evaluate(() => scrollTo(0, 1200));
    await expect(page.getByTestId("count-line")).toHaveClass(/border-line/);
    await panelButton(page).click();
    await expect(region).toBeInViewport({ ratio: 0.9 });
  }
});

test("with a saved wrist the size filter is one tick", async ({ page, baseURL, isMobile }) => {
  test.skip(isMobile, "the same panel");
  await saveWrist(page, baseURL, 56);
  await open(page, "/shop/bracelets");
  await panelButton(page).click();
  const tick = page.getByRole("checkbox", { name: /^Only pieces made in/ });
  await expect(tick).toHaveCount(1);
  await page.getByRole("checkbox", { name: "Only pieces made in Extended 11" }).check();
  await expect(cards(page)).toHaveCount(11);
  await expect(page).toHaveURL(/size=extended$/);
  await expect(page.getByTestId("count-line")).toContainText("Priced for your 7 in wrist");
});

test("the stuck line carries the chosen beads, and taking one off brings the pieces back into view", async ({ page }) => {
  await open(page, "/shop?metal=silver&stone=pearl,lapis,aventurine");
  const chosen = page.getByRole("list", { name: "Chosen beads" });
  await expect(chosen).toHaveCount(0);
  await page.evaluate(() => scrollTo(0, 700));
  await expect(chosen.getByRole("button")).toHaveCount(4);
  expect((await chosen.getByRole("button").first().boundingBox())!).toMatchObject({ width: 44, height: 44 });
  await page.getByRole("button", { name: "Remove Pearl" }).click();
  await expect(cards(page)).toHaveCount(2);
  await expect(cards(page).first().getByTestId("product-name")).toBeInViewport();
  await expect(page).toHaveURL(/metal=silver&stone=lapis,aventurine$/);
});

test("room to grow: sections by category, then one flat grid as soon as anything is chosen", async ({ page, isMobile }) => {
  await open(page, "/shop");
  const heads = page.getByRole("main").getByRole("heading", { level: 2 });
  expect(await heads.allInnerTexts()).toEqual(["Bracelets", "Necklaces", "Earrings", "Rings"]);
  const box = async (name: string) => (await cardOf(page, name).boundingBox())!;
  const third = (await box("Aurelia")).width, necklace = (await box("Aurelia Necklace")).width;
  if (isMobile) expect(necklace).toBeGreaterThan(third * 1.9);
  else {
    expect(necklace / third).toBeGreaterThan(1.45);
    const tops = await Promise.all(["Aurelia Hoops", "Perla Drops", "Filament Ring"].map(async (n) => (await box(n)).y));
    expect(new Set(tops.map(Math.round)).size).toBe(1);
    expect(Math.abs((await box("Filament Ring")).width - third)).toBeLessThan(1);
  }
  await bead(page, "yellow").check({ force: true });
  await expect(heads).toHaveCount(0);
  const seen = await cards(page).evaluateAll((a) => a.map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) }; }));
  const across = isMobile ? 2 : 3;
  seen.forEach((c, i) => { expect(c.w).toBe(seen[0].w); expect(c.x).toBe(seen[i % across].x); expect(c.y).toBe(seen[i - (i % across)].y); });
});

test("one piece alone: a large picture, its words, and what goes with it", async ({ page, isMobile }) => {
  await open(page, "/shop/rings");
  for (const address of ["", "/shop?stone=onyx"]) {
    if (address) await open(page, address);
    await expect(cards(page)).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Goes with it" })).toBeVisible();
    await expect(page.getByTestId("related-card")).toHaveCount(3);
    const pic = (await page.getByTestId("product-image").boundingBox())!, name = (await page.getByTestId("product-name").boundingBox())!;
    if (isMobile) { expect(pic.width).toBeGreaterThan(page.viewportSize()!.width * 0.85); expect(name.y).toBeGreaterThan(pic.y + pic.height - 1); }
    else { expect(pic.width / 1296).toBeGreaterThan(0.54); expect(name.x).toBeGreaterThan(pic.x + pic.width); }
    if (!address) { await expect(tray(page)).toHaveCount(0); await expect(panelButton(page)).toHaveCount(0); }
  }
});

test("a new category, or a fourth pair of earrings, needs data only", () => {
  const like = (slug: string, category: string): Product => ({ ...getProduct("aurelia-hoops")!, slug, category: category as Product["category"] });
  const more = [...PRODUCTS, like("a", "earrings"), like("b", "earrings")];
  expect(isSmall(more.filter((p) => p.category === "earrings"))).toBe(false); // so it gets the tray and the panel
  expect(sectionsOf(more).map((s) => [s.id, s.span, s.across])).toEqual([["bracelets", 6, 3], ["necklaces", 6, 2], ["earrings", 6, 3], ["rings", 2, 1]]);
  Object.assign(CATEGORIES, { anklets: { label: "Anklets", span: 2, one: "anklet", intro: "" } });
  (CATEGORY_IDS as string[]).push("anklets");
  try {
    expect(shopLinks(PRODUCTS).map((l) => l.label)).toEqual(["All", "Bracelets", "Necklaces", "Earrings", "Rings"]); // nothing in it yet
    const list = [...PRODUCTS, like("c", "anklets")];
    expect(shopLinks(list).at(-1)).toEqual({ href: "/shop/anklets", label: "Anklets" });
    expect(sectionsOf(list).at(-1)).toMatchObject({ id: "anklets", span: 2, across: 1 });
  } finally {
    (CATEGORY_IDS as string[]).pop();
    delete (CATEGORIES as Record<string, unknown>).anklets;
  }
});

test("nothing found: it names the choice and offers a way back with a true count", async ({ page }) => {
  await open(page, "/shop?stone=garnet&price=under-50");
  await expect(page.getByText("Nothing with garnet under $50")).toBeVisible();
  await page.getByRole("button", { name: "Remove the price limit, see 1 piece" }).click();
  await expect(cards(page)).toHaveCount(1);
  await expect(page.getByTestId("product-name")).toHaveText("Grenat");
  await open(page, "/shop?type=rings&stone=pearl");
  await page.getByRole("button", { name: "Clear everything" }).click();
  await expect(cards(page)).toHaveCount(19);
});

test("pressing silver turns the metal in place: no empty frame, all done within half a second", async ({ page }) => {
  await open(page, "/shop/bracelets");
  await expect.poll(() => page.getByTestId("product-image").first().locator("img").evaluate((i) => (i as HTMLImageElement).complete)).toBe(true);
  await page.waitForLoadState("networkidle");
  await bead(page, "silver").locator("..").hover();
  await page.waitForLoadState("networkidle");
  const film = await page.evaluate(async () => {
    const seen: { t: number; ready: number; sum: number; layers: number; src: string }[] = [], pic = () => document.querySelector("[data-turn=aurelia]")!;
    const input = document.querySelector<HTMLInputElement>('[data-testid=bead-tray] input[aria-label^="Silver"]')!, start = performance.now();
    input.click();
    while (performance.now() - start < 900) {
      await new Promise((r) => requestAnimationFrame(r));
      const imgs = [...pic().querySelectorAll("img")], strong = imgs.map((i) => ({ o: Number(getComputedStyle(i).opacity), ok: i.complete && i.naturalWidth > 0 }));
      seen.push({ t: performance.now() - start, ready: strong.filter((x) => x.ok).reduce((n, x) => n + x.o, 0), sum: strong.reduce((n, x) => n + x.o, 0), layers: [...document.querySelectorAll("[data-turn]")].filter((d) => d.children.length > 1).length, src: imgs[0].srcset });
    }
    return seen;
  });
  expect(film.length).toBeGreaterThan(20);
  for (const f of film) expect(f.ready, `at ${Math.round(f.t)} ms`).toBeGreaterThan(0.97); // the old and the new picture always add up to one
  expect(film.some((f) => f.layers > 0)).toBe(true);
  const done = film.find((f, i) => i > 2 && film.slice(i).every((x) => !x.layers))!;
  expect(done.t).toBeLessThan(process.env.DEMO_BASE_URL ? 560 : 850);
  expect(film.at(-1)!.src).toContain("aurelia-silver");
});

test("the metal also turns when the sections become one grid, and reduced motion changes at once", async ({ page }) => {
  await open(page, "/shop");
  await page.waitForLoadState("networkidle");
  await bead(page, "silver").locator("..").hover();
  await page.waitForLoadState("networkidle");
  const first = await page.evaluate(async () => {
    document.querySelector<HTMLInputElement>('[data-testid=bead-tray] input[aria-label^="Silver"]')!.click();
    await new Promise((r) => requestAnimationFrame(r));
    const i = document.querySelector<HTMLImageElement>("[data-turn=aurelia] img")!;
    return { src: i.srcset, ready: i.complete };
  });
  expect(first).toMatchObject({ src: expect.stringContaining("aurelia-yellow"), ready: true });
  await expect(page.locator("[data-turn=aurelia] img")).toHaveCount(1);
  await expect(page.locator("[data-turn=aurelia] img")).toHaveAttribute("srcset", /aurelia-silver/);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/shop/bracelets");
  await page.waitForLoadState("networkidle");
  await bead(page, "silver").locator("..").hover();
  await page.waitForLoadState("networkidle");
  const faded = await page.evaluate(async () => {
    document.querySelector<HTMLInputElement>('[data-testid=bead-tray] input[aria-label^="Silver"]')!.click();
    let n = 0;
    for (let i = 0; i < 20; i++) { await new Promise((r) => requestAnimationFrame(r)); n += document.getAnimations().filter((a) => a.effect instanceof KeyframeEffect && a.effect.target instanceof HTMLImageElement && Number(a.effect.getTiming().duration) > 1).length; }
    return n;
  });
  expect(faded).toBe(0);
  await expect(page.locator("[data-turn=aurelia] img")).toHaveAttribute("srcset", /aurelia-silver/);
});

test("no graphics context is ever created on a collection page", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { contexts: 0 });
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) { (window as unknown as { contexts: number }).contexts++; return (real as (...x: unknown[]) => unknown).apply(this, a); } as typeof real;
  });
  for (const address of ["/shop", "/shop/bracelets?metal=silver", "/shop/rings"]) {
    await page.goto(address);
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => (window as unknown as { contexts: number }).contexts)).toBe(0);
    await expect(page.locator("canvas")).toHaveCount(0);
  }
});

test("without JavaScript the whole shop is there, with links and no dead controls", async ({ browser, baseURL, viewport }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport }), page = await ctx.newPage();
  await page.goto("/shop");
  await expect(cards(page)).toHaveCount(19);
  for (let i = 0; i < 19; i++) await expect(cards(page).nth(i).getByRole("link").first()).toHaveAttribute("href", /^\/product\//);
  await expect(page.getByRole("main").getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("main").locator("input:visible")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Categories" }).getByRole("link")).toHaveCount(5);
  await ctx.close();
});

test("a gift: the buyer's wrist is left out of prices, sizes and links", async ({ page, baseURL }) => {
  await saveWrist(page, baseURL, 56);
  await page.goto("/gifts");
  await page.getByRole("link", { name: "$50 to $75" }).click();
  await expect(page).toHaveURL(/\/shop\?for=gift&price=50-75$/);
  await expect(cardOf(page, "Aurelia")).toContainText("from $68");
  await expect(page.getByTestId("card-size")).toHaveCount(0);
  await quickAdd(page, "Aurelia").click();
  const dialog = page.getByTestId("quick-add");
  await expect(dialog.getByRole("button", { name: "Choose a size" })).toBeDisabled();
  await expect(dialog).not.toContainText("next pieces");
  await dialog.getByText("Petite", { exact: true }).click();
  await dialog.getByRole("button", { name: "Add to bag, $68" }).click();
  await expect(bar(page)).toContainText("Aurelia, Petite");
  expect(await wristCookie(page)).toBe("56");
  await page.getByRole("button", { name: /myself$/ }).click();
  await expect(page).toHaveURL(/\/shop\?price=50-75$/);
  await expect(cardOf(page, "Aurelia")).toContainText("$74");
});

test("no sideways scroll, no errors and no missing picture, from 360 to 2560 px", async ({ page, isMobile }) => {
  test.skip(isMobile, "widths are set here");
  test.setTimeout(120_000);
  const wrong: string[] = [];
  page.on("pageerror", (e) => wrong.push(`${page.url()} ${e.message}`));
  page.on("console", (m) => m.type() === "error" && wrong.push(`${page.url()} ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && wrong.push(`${r.status()} ${r.url()}`));
  for (const width of [360, 390, 768, 1024, 1440, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    for (const address of ["/shop", "/shop/bracelets?metal=silver", "/shop/necklaces", "/shop/earrings", "/shop/rings", "/shop?stone=onyx", "/shop?stone=garnet&price=under-50"]) {
      await page.goto(address);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${address} ${width}`).toBeLessThanOrEqual(0);
    }
  }
  expect(wrong).toEqual([]);
});

test("the page does not move while it loads", async ({ page }) => {
  await page.addInitScript(() => { Object.assign(window, { moved: 0 }); new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) (window as unknown as { moved: number }).moved += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  for (const address of ["/shop", "/shop?stone=onyx&metal=yellow", "/shop/rings"]) {
    await page.goto(address);
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => (window as unknown as { moved: number }).moved), address).toBeLessThan(0.02);
  }
});

test("empty query stays an empty address", () => expect(queryString(EMPTY)).toBe(""));
