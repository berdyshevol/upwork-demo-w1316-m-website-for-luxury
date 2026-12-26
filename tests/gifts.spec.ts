import { test, expect, type Page } from "@playwright/test";
import { GIFT_SETS } from "../lib/bundles";
import { getProduct } from "../lib/catalog";
import { asksSize, giftHref, parseGiftView, RECIPIENTS, setPrice } from "../lib/gifts";
import { SIZE_CHART } from "../lib/options";

const NOTE = "Happy birthday, Mama. You wore pearls to every school play and never once took them off to garden. These are for every day too: the market, the rain, the piano. Wear them until they feel like yours. M";
const card = (page: Page) => page.getByLabel("Message on the card");
const cards = (page: Page) => page.getByTestId("product-card");
const names = (page: Page) => page.getByTestId("product-name").allInnerTexts();
const who = (page: Page, name: string) => page.getByRole("navigation", { name: "Who is it for" }).getByRole("link", { name });
const size = (page: Page, name: string) => page.getByRole("group", { name: "Bracelet size, if you know it" }).getByRole("link", { name });
const bar = (page: Page) => page.getByTestId("bag-bar");
const cookie = async (page: Page, name: string) => (await page.context().cookies()).find((c) => c.name === name)?.value;
const gift = async (page: Page) => JSON.parse(decodeURIComponent((await cookie(page, "eleve-gift")) ?? "null")) as { wrap: boolean; note: string } | null;
/** The page listens: a press on a person is answered on the spot. */
const open = async (page: Page, address = "/gifts") => { await page.goto(address); await page.waitForLoadState("networkidle"); };

test("the address and the set prices come from the catalogue", () => {
  expect(parseGiftView(new URLSearchParams("who=friend&size=petite"))).toEqual({ who: "friend", size: "petite" });
  expect(parseGiftView(new URLSearchParams("who=nobody&size=huge"))).toEqual({ who: "mother", size: null });
  expect(giftHref({ who: "friend", size: "classic" })).toBe("/gifts?who=friend&size=classic");
  for (const r of RECIPIENTS) { expect(r.picks).toHaveLength(4); for (const s of [r.lead, ...r.picks]) expect(getProduct(s), s).toBeTruthy(); }
  const by = (slug: string) => GIFT_SETS.find((b) => b.slug === slug)!;
  expect(asksSize(by("two-of-us"))).toBe(false);
  expect(setPrice(by("two-of-us"), "extended")).toEqual({ price: 168, from: false });
  expect(setPrice(by("her-letter"), null)).toEqual({ price: 168, from: true });
  expect(setPrice(by("her-letter"), "extended")).toEqual({ price: 174, from: false });
});

test("phone: the pieces come early and the page is short", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const top = await cards(page).first().evaluate((el) => el.getBoundingClientRect().top + scrollY), add = await page.getByRole("button", { name: /^Quick add/ }).first().evaluate((el) => el.getBoundingClientRect().top + scrollY);
  expect(top).toBeLessThanOrEqual(960);
  expect(add).toBeLessThanOrEqual(1250);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(3600);
  const tops = await Promise.all(SIZE_CHART.map((s) => size(page, s.label).evaluate((el) => Math.round(el.getBoundingClientRect().top))));
  expect(new Set(tops).size).toBe(1);
});

test("another person: other pieces, another bracelet, the same words, no jump", async ({ page }) => {
  await open(page);
  await expect(cards(page)).toHaveCount(4);
  await card(page).fill("For Léa");
  const before = await names(page), field = await card(page).elementHandle();
  await who(page, "For bridesmaids").scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  await who(page, "For bridesmaids").click();
  await expect(page).toHaveURL(/\/gifts\?who=bridesmaids$/);
  await expect(page.getByTestId("lead-link")).toContainText("Rosé Quartz");
  await expect(page.getByTestId("card-bracelet").getByRole("img")).toHaveAttribute("alt", "Rosé Quartz");
  await expect(cards(page)).toHaveCount(4);
  expect(await names(page)).not.toEqual(before);
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await expect(card(page)).toHaveValue("For Léa");
  expect(await field!.evaluate((el) => el.isConnected)).toBe(true);
});

test("a full note fits on the card, grows it, and is never covered by the bracelet", async ({ page, isMobile }) => {
  expect(NOTE).toHaveLength(200);
  for (const width of isMobile ? [320, 390] : [768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const r of RECIPIENTS) {
      await open(page, `/gifts?who=${r.id}`);
      await card(page).fill(NOTE);
      await expect(page.getByText("0 characters left")).toBeVisible();
      const seen = await page.getByTestId("card-bracelet").locator("img").last().evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        const field = document.querySelector<HTMLTextAreaElement>("#card-note")!, f = field.getBoundingClientRect(), s = getComputedStyle(field), b = img.getBoundingClientRect();
        const words = { left: f.left + parseFloat(s.paddingLeft), right: f.right - parseFloat(s.paddingRight), top: f.top + parseFloat(s.paddingTop) };
        const c = document.createElement("canvas"), g = c.getContext("2d")!;
        c.width = Math.round(b.width); c.height = Math.round(b.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        const from = Math.max(0, Math.round(words.top - b.top)), d = from < c.height ? g.getImageData(0, from, c.width, c.height - from).data : [];
        let beads = 0; // beads are solid, the shadow is not
        for (let i = 3; i < d.length; i += 4) if (d[i] > 200) beads++;
        return { beads, scrolls: field.scrollHeight - field.clientHeight, size: parseFloat(s.fontSize) };
      });
      expect(seen.beads, `${r.id} ${width}`).toBe(0);
      expect(seen.scrolls).toBeLessThanOrEqual(1);
      expect(seen.size).toBeGreaterThanOrEqual(22);
    }
  }
});

test("the words go into the bag and to checkout, word for word, and survive a reload", async ({ page }) => {
  await open(page, "/gifts?who=friend&size=classic");
  await card(page).fill("For Léa,\n100% yours. \"Always\"");
  await expect(page.getByTestId("card-kept")).toHaveText("Kept for your bag");
  await page.reload();
  await expect(card(page)).toHaveValue("For Léa,\n100% yours. \"Always\"");
  await page.getByRole("button", { name: "Quick add Duet in Classic" }).click();
  await page.goto("/cart");
  await expect(page.getByRole("checkbox", { name: /gift/ })).toBeChecked();
  await expect(card(page)).toHaveValue("For Léa,\n100% yours. \"Always\"");
  await page.goto("/checkout");
  await expect(page.getByTestId("card-note").first()).toHaveText("For Léa,\n100% yours. \"Always\"", { useInnerText: true });
});

test("words typed before the page is ready are kept", async ({ page }) => {
  let go = () => {};
  const held = new Promise<void>((ok) => (go = ok));
  await page.route(/\.js(\?|$)/, async (r) => { await held; await r.continue(); });
  await page.goto("/gifts", { waitUntil: "commit" });
  await card(page).pressSequentially("Early words");
  go();
  await expect(page.getByTestId("card-kept")).toHaveText("Kept for your bag");
  await expect(card(page)).toHaveValue("Early words");
  expect((await gift(page))?.note).toBe("Early words");
});

test("cleared words take the wrapping with them, unless a piece was added here", async ({ page }) => {
  await open(page, "/gifts?size=classic");
  await card(page).fill("Hello");
  expect(await gift(page)).toEqual({ wrap: true, note: "Hello" });
  await card(page).fill("");
  expect((await gift(page))?.wrap).toBe(false);
  await page.getByRole("button", { name: "Quick add Marisol in Classic" }).click();
  await card(page).fill("Hello");
  await card(page).fill("");
  expect((await gift(page))?.wrap).toBe(true);
});

test("without JavaScript the address still chooses the person and the size", async ({ browser, baseURL, viewport }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport }), page = await ctx.newPage();
  await page.goto("/gifts?who=friend&size=petite");
  await expect(who(page, "For a best friend")).toHaveAttribute("aria-current", "true");
  await expect(size(page, "Petite")).toHaveAttribute("aria-current", "true");
  await expect(page.getByTestId("gift-wrist")).toHaveText("For a wrist of 5 to 5.5 in");
  await expect(cards(page)).toHaveCount(4);
  await expect(cards(page).first()).toContainText("Cordelia Initial");
  await who(page, "For your partner").click();
  await expect(page).toHaveURL(/\/gifts\?who=partner&size=petite$/);
  await expect(cards(page).filter({ hasText: "Noir Onyx" })).toContainText("Classic, a loose fit");
  const res = await page.goto("/gifts?who=nobody&size=huge&size=petite&who=friend");
  expect(res!.status()).toBe(200);
  await expect(who(page, "For your mother")).toHaveAttribute("aria-current", "true");
  await ctx.close();
});

test("old links with a # still choose the person", async ({ page }) => {
  await open(page, "/gifts#partner");
  await expect(who(page, "For your partner")).toHaveAttribute("aria-current", "true");
  await expect(cards(page).first()).toContainText("Solenne");
  await page.evaluate(() => { location.hash = "friend"; });
  await expect(page).toHaveURL(/\/gifts\?who=friend$/);
  await expect(cards(page).first()).toContainText("Cordelia Initial");
});

test("size known: two bracelets with two taps, wrapped, and Undo takes back one", async ({ page }) => {
  await open(page, "/gifts?who=mother");
  await size(page, "Generous").click();
  await expect(page).toHaveURL(/\/gifts\?who=mother&size=generous$/);
  await expect(cards(page).filter({ hasText: "Aurelia" })).not.toContainText("Your size");
  await page.getByRole("button", { name: "Quick add Marisol in Generous" }).click();
  expect(await cookie(page, "eleve-cart")).toBe("marisol~generous");
  expect((await gift(page))?.wrap).toBe(true);
  await page.getByRole("button", { name: "Quick add Aurelia in Generous" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/gifts/);
  await expect(page.getByTestId("cart-count")).toHaveText("2");
  await expect(bar(page)).toContainText("Aurelia, Generous");
  await expect(bar(page)).toContainText("This order will be gift wrapped");
  await bar(page).getByRole("button", { name: /^Undo/ }).click();
  await expect(page.getByTestId("cart-count")).toHaveText("1");
  expect((await gift(page))?.wrap).toBe(true); // the first piece turned it on
  await expect(bar(page)).toContainText("Aurelia taken out");
});

test("Undo turns wrapping off only where this add turned it on, and never touches the words", async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: "eleve-cart", value: "perla-drops~silver*2", url: baseURL! }]);
  await open(page, "/gifts?size=classic");
  await page.getByRole("button", { name: "Quick add Marisol in Classic" }).click();
  await bar(page).getByRole("button", { name: /^Undo/ }).click();
  await expect(page.getByTestId("cart-count")).toHaveText("2");
  expect((await gift(page))?.wrap).toBe(false);
  await page.getByRole("button", { name: "Quick add Marisol in Classic" }).click();
  await card(page).fill("Keep me");
  await bar(page).getByRole("button", { name: /^Undo/ }).click();
  expect(await gift(page)).toEqual({ wrap: true, note: "Keep me" });
});

test("size unknown: the dialog asks once, and its answer sizes the page", async ({ page }) => {
  await open(page, "/gifts?who=friend");
  await page.getByRole("button", { name: "Quick add Rosé Quartz" }).click();
  const dialog = page.getByTestId("quick-add");
  await expect(dialog.locator("input:checked")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Choose a size" })).toBeDisabled();
  await dialog.getByText("Petite", { exact: true }).click();
  await dialog.getByRole("button", { name: "Add to bag, $62" }).click();
  await expect(size(page, "Petite")).toHaveAttribute("aria-current", "true");
  expect(await cookie(page, "eleve-wrist")).toBeUndefined();
  await page.getByRole("button", { name: "Quick add Duet in Petite" }).click();
  await expect(page.getByTestId("cart-count")).toHaveText("2");
  // A letter is still asked for.
  await page.getByRole("button", { name: "Quick add Cordelia Initial in Petite" }).click();
  await expect(dialog.getByRole("button", { name: "Choose a letter" })).toBeDisabled();
});

test("the buyer's own wrist changes nothing here, and nothing here changes it", async ({ page, baseURL }) => {
  const look = async () => { const out = []; for (const a of ["/gifts", "/gifts?who=bridesmaids&size=extended"]) { await open(page, a); out.push(await cards(page).allInnerTexts(), await page.getByTestId("bundle-card").allInnerTexts()); } return out; };
  const before = await look();
  expect(before.flat().join()).toContain("Not made in Extended");
  await page.context().addCookies([{ name: "eleve-wrist", value: "56", url: baseURL! }]);
  const after = await look();
  expect(after).toEqual(before);
  expect(after.flat().join()).not.toContain("Your size");
  await expect(cards(page).filter({ hasText: "Luna Moonstone" }).getByRole("button", { name: /^Quick add/ })).toHaveCount(0);
  await size(page, "Petite").click();
  await page.getByRole("button", { name: "Quick add Rosé Quartz in Petite" }).click();
  await expect(page.getByTestId("cart-count")).toHaveText("1");
  expect(await cookie(page, "eleve-wrist")).toBe("56");
});

test("measuring one she wears: figures from the size table, and a row sets the size", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Measure one she already wears" }).click();
  const sheet = page.getByTestId("measure-sheet");
  for (const [i, mm] of [49, 53, 57, 61].entries()) await expect(sheet.getByRole("listitem").nth(i)).toHaveText(`${SIZE_CHART[i].label}about ${mm} mm`);
  await expect(sheet).toContainText("the larger one is better");
  await sheet.getByRole("button", { name: /^Generous/ }).click();
  await expect(sheet).toHaveCount(0);
  await expect(size(page, "Generous")).toHaveAttribute("aria-current", "true");
  await expect(size(page, "Generous")).toBeFocused();
  await expect(page.getByRole("link", { name: "Clear" })).toBeVisible();
  await page.getByRole("link", { name: "Clear" }).click();
  await expect(page).toHaveURL(/\/gifts\?who=mother$/);
});

test("Her Letter: no letter and no size is guessed, and the ready button says the price", async ({ page }) => {
  await open(page, "/gifts/her-letter");
  const main = page.getByRole("main"), letter = page.getByLabel(/^Letter for/);
  await expect(letter).toHaveValue("");
  await expect(main.getByText("Shown with the letter A", { exact: false })).toBeVisible();
  await expect(main.getByRole("button", { name: "Choose a letter" })).toBeDisabled();
  await letter.selectOption("A");
  await expect(main.getByRole("button", { name: "Choose a size" })).toBeDisabled();
  await page.getByLabel("Bracelet size").selectOption("extended");
  await main.getByRole("button", { name: "Add both to bag, $174" }).click();
  expect(await cookie(page, "eleve-cart")).toBe("cordelia-initial~A~extended,aurelia-hoops");
  expect((await gift(page))?.wrap).toBe(true);
});

test("gift sets: the size goes along from the gift page, and Two of Us keeps its two", async ({ page }) => {
  await open(page, "/gifts?size=petite");
  await page.getByTestId("bundle-card").filter({ hasText: "The First Stack" }).click();
  await expect(page).toHaveURL(/\/gifts\/first-stack\?size=petite$/);
  await expect(page.getByRole("button", { name: "Add both to bag, $130" })).toBeEnabled();
  await page.goto("/gifts/first-stack");
  await expect(page.getByRole("button", { name: "Choose a size" })).toBeDisabled();
  await page.goto("/gifts/two-of-us?size=petite");
  await expect(page.getByLabel("Bracelet size")).toHaveCount(0);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Add both to bag, $168" }).click();
  expect(await cookie(page, "eleve-cart")).toBe("marisol,marisol~petite");
});

test("by keyboard alone: person, size, piece, undo", async ({ page }) => {
  await open(page);
  const press = async (l: ReturnType<Page["locator"]>) => { await l.focus(); expect(await l.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none"); await page.keyboard.press("Enter"); };
  await page.keyboard.press("Tab"); // the ring shows for the keyboard
  await press(who(page, "For your partner"));
  await expect(who(page, "For your partner")).toHaveAttribute("aria-current", "true");
  await press(size(page, "Classic"));
  await press(page.getByRole("button", { name: "Quick add Grenat in Classic" }));
  await expect(bar(page)).toContainText("Grenat, Classic");
  await press(bar(page).getByRole("button", { name: /^Undo/ }));
  await expect(page.getByTestId("cart-count")).toHaveText("0");
  await expect(page.getByRole("button", { name: "Quick add Grenat in Classic" })).toBeFocused();
});

test("nothing moves by itself, and the bracelet changes at once with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => { Object.assign(window, { moved: 0 }); new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) (window as unknown as { moved: number }).moved += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  for (const address of ["/about", "/contact", "/gifts"]) {
    await open(page, address);
    expect(await page.evaluate(() => document.getAnimations().length), address).toBe(0);
    expect(await page.evaluate(() => (window as unknown as { moved: number }).moved), address).toBeLessThan(0.02);
  }
  await who(page, "For your partner").click();
  await expect(page.getByTestId("card-bracelet").getByRole("img")).toHaveAttribute("alt", "Solenne");
  expect(await page.evaluate(() => document.getAnimations().filter((a) => (a.effect?.getTiming().duration as number) > 1).length)).toBe(0);
});
