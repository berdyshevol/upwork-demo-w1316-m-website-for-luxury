import { test, expect, type Locator, type Page } from "@playwright/test";
import { CARE } from "../lib/care";
import { BEAD_IDS } from "../lib/beads";
import { getProduct, optionsOf, PRODUCTS, STACKABLE, wornWith } from "../lib/catalog";
import { macroMm, macroPiece, macroSrcSet } from "../lib/renders";

// The product page: one buying row, a picture that stays in view on a phone, one total, and the beads enlarged.
test.use({ launchOptions: { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } });
type Bead = { key: string; x: number; y: number; r: number; front: boolean };
type StageCanvas = HTMLCanvasElement & { stage: { drawn: number; beads(): Bead[] } };

const drawer = (page: Page) => page.getByTestId("cart-drawer");
const stage = (page: Page) => page.getByTestId("stage");
const strip = (page: Page) => page.getByTestId("strip");
const row = (page: Page) => page.getByTestId("buying-row");
const main = (page: Page) => row(page).locator("button").filter({ hasText: /^(Add|Choose a letter|Sold out|Not made)/ });
const wear = (page: Page) => page.locator("section[aria-labelledby=wear-with]");
const box = async (l: Locator) => (await l.boundingBox())!;
const phone = (page: Page, height = 664, width = 390) => page.setViewportSize({ width, height });
/** The page listens: the slider answers. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(stage(page).or(page.getByTestId("product-hero-image"))).toBeVisible();
  await page.waitForFunction(() => { const b = document.querySelector("[data-testid=buying-row] button"); return !!b && Object.keys(b).some((k) => k.startsWith("__reactProps")); });
}
async function live(page: Page, path: string) {
  await open(page, path);
  await expect(stage(page)).not.toHaveAttribute("data-mode", "poster", { timeout: 20_000 });
  test.skip((await stage(page).getAttribute("data-mode")) === "still", "no graphics chip here");
}

test("desktop: picture, metals, wrist, price and button are on the first screen, and nothing on it is boxed", async ({ page, isMobile }) => {
  if (isMobile) await phone(page, 844); else await page.setViewportSize({ width: 1440, height: 900 });
  for (const slug of ["marisol", "aurelia"]) {
    await open(page, `/product/${slug}`);
    if (!isMobile) for (const el of [stage(page), row(page).locator("fieldset").first(), page.getByTestId("wrist"), page.getByTestId("product-price"), main(page), row(page).getByRole("button", { name: "Extended" })]) {
      const b = await box(el);
      expect(b.y, slug).toBeGreaterThanOrEqual(0);
      expect(b.y + b.height, slug).toBeLessThanOrEqual(900);
    }
    const boxed = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main button, main a, main label, main select, main fieldset, main div")].filter((el) => {
      const r = el.getBoundingClientRect(), s = getComputedStyle(el);
      return r.width && r.top < innerHeight && s.visibility !== "hidden" && [s.borderTopWidth, s.borderLeftWidth, s.borderRightWidth, s.borderBottomWidth].every((w) => parseFloat(w) > 0);
    }).map((el) => el.outerHTML.slice(0, 80)));
    expect(boxed, slug).toEqual([]);
    const seen = await stage(page).locator("button").evaluateAll((all) => all.filter((b) => getComputedStyle(b).opacity !== "0").map((b) => [b.textContent, getComputedStyle(b).textDecorationLine]));
    expect(seen).toEqual([["Look closer", "underline"]]);
  }
});

test("size is chosen in one place: four names, each under its own quarter of the scale", async ({ page }) => {
  await open(page, "/product/aurelia");
  await expect(page.getByRole("main").getByRole("button", { name: /^(Petite|Classic|Generous|Extended)$/ })).toHaveCount(4);
  const track = await box(page.getByTestId("wrist")), quarter = (track.width - 26) / 4;
  for (const [i, name] of ["Petite", "Classic", "Generous", "Extended"].entries()) {
    const b = await box(row(page).getByRole("button", { name }).locator("span").first());
    expect(Math.abs(b.x + b.width / 2 - (track.x + 13 + quarter * (i + 0.5))), name).toBeLessThan(2);
  }
  await row(page).getByRole("button", { name: "Extended" }).click();
  await expect(page.getByTestId("reading")).toHaveText("6¾ in wrist: Extended, about 67 beads");
  await expect(page.getByTestId("product-price")).toHaveText("$74");
  await expect(page.getByTestId("wrist")).toHaveValue("54");
  await expect(row(page).getByRole("button", { name: "Extended" })).toHaveAttribute("aria-pressed", "true");
});

test("narrow phones: sizes and metals neither wrap nor touch; no page is wider than the screen", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  const widths = isMobile ? [320, 360, 390] : [320, 768, 1024, 1440, 2560];
  for (const width of widths) for (const slug of ["aurelia", "cordelia-initial", "filament-ring", "perla-drops"]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, `/product/${slug}`);
    const where = `${slug} at ${width}`;
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), where).toBeLessThanOrEqual(0);
    if (width > 400) continue;
    for (const words of ["button[aria-pressed] > span:first-child", "label:has([name=pdp-finish])"]) {
      const all = await row(page).locator(words).evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, h: r.height }; }));
      all.slice(1).forEach((b, i) => { expect(b.l - all[i].r, `${where}: gap`).toBeGreaterThanOrEqual(5); expect(b.t, where).toBe(all[i].t); });
      for (const b of all) expect(b.h, where).toBeLessThanOrEqual(46);
    }
  }
});

test("phone: a working buy button is in sight at every scroll position, and the bar never covers the footer", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  test.setTimeout(120_000);
  await phone(page);
  for (const [i, slug] of ["marisol", "aurelia-necklace"].entries()) {
    await open(page, `/product/${slug}`);
    const bar = page.getByTestId("buy-bar");
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= height; y += 90) {
      await page.evaluate((to) => scrollTo(0, to), y);
      await expect.poll(() => page.evaluate(() => {
        // The middle of a buy button must be the button itself, not something lying on it.
        const all = [document.querySelector("[data-testid=buying-row] button.bg-lacquer"), document.querySelector("[data-testid=buy-bar] button")];
        return all.some((b) => { const r = b!.getBoundingClientRect(); return r.bottom <= innerHeight && [r.top + 3, r.bottom - 3].every((yy) => b!.contains(document.elementFromPoint(r.left + r.width / 2, yy))); });
      }), { message: `${slug} at ${y}`, timeout: 2000 }).toBe(true);
    }
    const foot = await box(page.locator("footer"));
    expect(foot.y + foot.height).toBeLessThanOrEqual((await box(bar)).y + 1);
    await bar.getByRole("button").click();
    await expect(drawer(page).getByTestId("cart-line")).toHaveCount(i + 1);
  }
});

test("phone: the front of the strands stays in view while pieces are put on, and scrolling redraws nothing", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  for (const [height, band] of [[664, 160], [844, 190]]) {
    await phone(page, height);
    await live(page, "/product/marisol");
    for (const [i, slug] of ["aurelia", "luna-moonstone", "rose-quartz"].entries()) {
      const b = wear(page).locator("button[aria-pressed]").nth(i);
      await b.scrollIntoViewIfNeeded();
      await b.click();
      await page.waitForTimeout(900);
      const front = await page.evaluate((key) => {
        const c = document.querySelector("canvas") as StageCanvas, top = c.getBoundingClientRect().top;
        return c.stage.beads().filter((x) => x.key === key && x.front && top + x.y - x.r > 56 && top + x.y + x.r < innerHeight).length;
      }, slug);
      expect(front, `${slug} at ${height}`).toBeGreaterThanOrEqual(4);
    }
    const seen = await stage(page).boundingBox();
    expect(Math.abs(seen!.y + seen!.height - 56 - band)).toBeLessThanOrEqual(2);
    // Stuck: the light rests, so a scroll costs no drawing, and the canvas keeps its size.
    await page.evaluate(() => (document.querySelector("[aria-labelledby=wear-with]") as HTMLElement).scrollIntoView({ block: "center" }));
    await page.waitForTimeout(900);
    const state = () => page.evaluate(() => { const c = document.querySelector("canvas") as StageCanvas; return [c.width, c.height, c.stage.drawn]; });
    await expect(page.getByTestId("held")).toHaveAttribute("data-stuck", "true");
    const before = await state();
    for (let i = 0; i < 6; i++) { await page.evaluate((d) => scrollBy(0, d), i % 2 ? 20 : -20); await page.waitForTimeout(60); }
    expect(await state()).toEqual(before);
  }
});

test("the picture is held only on an upright phone or tablet", async ({ page }) => {
  await open(page, "/product/aurelia");
  for (const [width, height, held] of [[390, 844, true], [390, 600, true], [390, 590, false], [844, 390, false], [768, 1024, true], [1024, 1366, false], [1440, 900, false]] as const) {
    await page.setViewportSize({ width, height });
    expect(await page.getByTestId("held").evaluate((el) => getComputedStyle(el).position === "sticky"), `${width} x ${height}`).toBe(held);
  }
});

test("one total everywhere with one, two and four pieces, and exactly those go into the bag", async ({ page }) => {
  await open(page, "/product/marisol");
  const says = async (total: string, n: number) => {
    await expect(page.getByTestId("product-price")).toHaveText(total);
    await expect(page.getByTestId("bar-price")).toHaveText(total);
    await expect(main(page)).toHaveText(n > 1 ? `Add ${n} to bag, ${total}` : "Add to bag");
    await expect(page.getByTestId("pieces")).toHaveCount(n > 1 ? 1 : 0);
    if (n > 1) { await expect(page.getByTestId("pieces")).toHaveText(`${n} pieces`); await expect(page.getByTestId("buy-bar")).toContainText(`${n} pieces, Classic`); }
  };
  const toggle = (name: RegExp) => wear(page).getByRole("button", { name }).click();
  await says("$84", 1);
  await toggle(/^Aurelia/);
  await says("$152", 2);
  await toggle(/^Luna Moonstone/);
  await toggle(/^Rosé Quartz/);
  await says("$302", 4);
  await main(page).click();
  await expect(drawer(page).getByTestId("cart-line")).toHaveCount(4);
  await expect(drawer(page).getByTestId("cart-subtotal")).toHaveText("$302");
  await page.keyboard.press("Escape");
  await toggle(/^Aurelia/);
  await says("$234", 3);
});

test("the letter is never guessed: nothing is added until one is chosen, and an A stays chosen", async ({ page, isMobile }) => {
  await open(page, "/product/cordelia-initial");
  const letter = page.getByLabel("Letter");
  await expect(row(page)).toContainText("Shown with the letter A");
  await expect(main(page)).toHaveText("Choose a letter");
  await main(page).click();
  await expect(letter).toBeFocused();
  if (isMobile) {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.getByTestId("buy-bar").getByRole("button", { name: "Choose a letter" }).click();
    await expect(letter).toBeFocused();
    await expect(letter).toBeInViewport();
  }
  await expect(page.getByTestId("cart-count")).toHaveText("0");
  await letter.selectOption("A");
  await expect(main(page)).toHaveText("Add to bag");
  await expect(page).toHaveURL(/initial=A/);
  await page.reload();
  await expect(letter).toHaveValue("A");
  await expect(row(page)).not.toContainText("Shown with");
  await main(page).click();
  await expect(drawer(page).getByTestId("cart-line")).toContainText("Letter A");
});

test("bead size: 3 mm and 5 mm link to each other and keep the metal and the wrist", async ({ page }) => {
  await open(page, "/product/aurelia");
  await page.getByRole("radio", { name: "sterling silver" }).check({ force: true });
  await page.getByTestId("wrist").fill("53");
  const sizes = page.getByRole("list", { name: "Bead size" });
  await expect(sizes.locator("[aria-current]")).toHaveText("3 mm beads");
  await sizes.getByRole("link", { name: "5 mm beads, $86" }).click();
  await expect(page.getByTestId("name")).toHaveText("Solenne");
  await expect(page.getByTestId("reading")).toContainText("6⅝ in wrist: Extended");
  await expect(page.getByRole("radio", { name: "sterling silver" })).toBeChecked();
  await expect(page.getByTestId("product-price")).toHaveText("$86");
  await expect(sizes.getByRole("link")).toHaveText("3 mm beads, $60");
  await open(page, "/product/marisol");
  await expect(sizes).toHaveCount(0);
});

test("prices and stock are said before a choice is made, in words", async ({ page }) => {
  await open(page, "/product/aurelia");
  const metal = (value: string) => row(page).locator(`label:has(input[value=${value}])`);
  await expect(metal("silver")).toContainText("$54");
  await open(page, "/product/rose-quartz");
  await expect(metal("rose")).not.toContainText("$"); // both cost the same
  await open(page, "/product/solenne?size=petite");
  await expect(metal("rose")).toContainText("Sold out");
  await expect(metal("rose").getByText("Rose gold")).toHaveCSS("text-decoration-line", "line-through");
  await metal("rose").click();
  await expect(main(page)).toHaveText("Sold out");
  await expect(row(page).getByRole("button", { name: /^Petite\s*, sold out$/ })).toBeVisible();
  await open(page, "/product/marisol-choker");
  await expect(row(page).locator("label", { hasText: "15 in" })).toContainText("$166");
});

test("how to measure: a sheet on the page that changes nothing until its size is used", async ({ page, browser, baseURL }) => {
  await open(page, "/product/aurelia");
  const link = page.getByRole("link", { name: "How to measure" }), sheet = page.getByTestId("measure-sheet");
  const cookie = async () => (await page.context().cookies()).find((c) => c.name === "eleve-wrist")?.value;
  await link.click();
  await sheet.getByTestId("wrist").fill("54");
  await expect(sheet.getByTestId("measure-size")).toHaveText("6¾ in wrist: Extended");
  await expect(sheet).toContainText("17.1 cm. Extended is 7.5 in (19.1 cm) inside.");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(link).toBeFocused();
  await expect(page.getByTestId("reading")).toContainText("6 in wrist: Classic");
  expect(await cookie()).toBeUndefined();
  await link.press("Enter");
  await sheet.getByTestId("wrist").fill("54");
  await sheet.getByRole("button", { name: "Use this size" }).click();
  await expect(link).toBeFocused();
  await expect(page.getByTestId("reading")).toContainText("6¾ in wrist: Extended");
  await expect(page.getByTestId("product-price")).toHaveText("$74");
  expect(await cookie()).toBe("54");
  await expect(page).toHaveURL(/\/product\/aurelia/);

  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL }), plain = await ctx.newPage();
  await plain.goto("/product/aurelia");
  await plain.getByRole("link", { name: "How to measure" }).click();
  await expect(plain).toHaveURL(/\/size-guide$/);
  await ctx.close();
});

test("ring sizes by the inside of a ring that fits", async ({ page }) => {
  await open(page, "/product/filament-ring");
  await page.getByRole("link", { name: "How to measure" }).click();
  const sheet = page.getByTestId("measure-sheet");
  expect(await sheet.locator("label").allInnerTexts().then((all) => all.map((t) => t.replace(/\s+/g, " ")))).toEqual(["US 5 15.7 mm", "US 6 16.5 mm", "US 7 17.3 mm", "US 8 18.1 mm", "US 9 18.9 mm"]);
  await sheet.locator("label", { hasText: "US 9" }).click();
  await sheet.getByRole("button", { name: "Use this size" }).click();
  await expect(page.getByTestId("reading")).toHaveText("US 9, 18.9 mm inside");
  await expect(page).toHaveURL(/ring=us9/);
});

test("the enlarged strip: the accent in the middle, a true 10 mm, lazy, and in the chosen metal and letter", async ({ page, isMobile }) => {
  for (const p of PRODUCTS) {
    if (p.strand.drop) continue;
    const metal = p.options.finish?.[0], piece = macroPiece(p.slug, 21), s = piece.strands[0], mid = s.n >> 1;
    expect(s.n % 2, p.slug).toBe(1);
    if (p.strand.pattern.filter((b) => b === "metal").length === 1 && metal) expect(s.beads[mid % s.beads.length], p.slug).toBe(metal);
  }
  await page.addInitScript(() => { Object.assign(window, { moved: 0 }); new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) (window as unknown as { moved: number }).moved += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await open(page, "/product/marisol");
  await expect(strip(page).locator("img")).toHaveAttribute("loading", "lazy");
  await strip(page).scrollIntoViewIfNeeded();
  const img = strip(page).locator("img").last();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  expect(asked.some((u) => u.includes(isMobile ? "/macro/marisol-yellow-phone-" : "/macro/marisol-yellow-desk-"))).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { moved: number }).moved)).toBeLessThan(0.02);
  const mark = await box(page.getByTestId("ten-mm")), pic = await box(img), mm = macroMm(getProduct("marisol")!, isMobile ? "phone" : "desk");
  expect(Math.abs(mark.width / (pic.width / mm) / 10 - 1)).toBeLessThan(0.05);
  expect(await img.getAttribute("alt")).toContain("6 freshwater pearl beads, then 1 14k gold-filled bead");
  await page.getByRole("radio", { name: "sterling silver" }).check({ force: true });
  await expect(strip(page).locator("img")).toHaveCount(1);
  await expect(img).toHaveAttribute("srcset", /marisol-silver/);
  await open(page, "/product/cordelia-initial?initial=M");
  await expect(img).toHaveAttribute("srcset", new RegExp(macroSrcSet(getProduct("cordelia-initial")!, { initial: "M" }, "desk").split(" ")[0]));
  await page.getByLabel("Letter").selectOption("Q");
  await expect(img).toHaveAttribute("srcset", /yellow-q/);
});

test("the strip fades from metal to metal in 180 ms, and changes at once with reduced motion", async ({ page }) => {
  const watch = () => page.evaluate(() => { const w = window as unknown as { fades: number[] }, run = Element.prototype.animate; w.fades = []; Element.prototype.animate = function (this: Element, frames, how) { if (this.closest("[data-testid=strip]")) w.fades.push((how as KeyframeAnimationOptions).duration as number); return run.call(this, frames, how); }; });
  const fades = () => page.evaluate(() => (window as unknown as { fades: number[] }).fades);
  const silver = () => page.getByRole("radio", { name: "sterling silver" }).evaluate((el: HTMLInputElement) => el.click()); // without leaving the strip
  await open(page, "/product/marisol");
  await strip(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await watch();
  await silver();
  await expect.poll(async () => (await fades()).length).toBeGreaterThan(0);
  expect(new Set(await fades())).toEqual(new Set([180]));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/product/marisol");
  await strip(page).scrollIntoViewIfNeeded();
  await watch();
  await silver();
  await expect(strip(page).locator("img").last()).toHaveAttribute("srcset", /marisol-silver/);
  await expect(strip(page).locator("img")).toHaveCount(1);
  expect(await fades()).toEqual([]);
});

test("add to stack takes everything that is on, or nothing", async ({ page }) => {
  await open(page, "/product/marisol");
  await wear(page).getByRole("button", { name: /^Aurelia/ }).click();
  await wear(page).getByRole("button", { name: /^Luna/ }).click();
  const add = () => page.getByRole("button", { name: "Add to stack" }).click(), count = page.getByTestId("stack-count");
  await add();
  await expect(page.getByText("Added to your stack")).toBeVisible();
  await add();
  if (await count.count()) await expect(count.first()).toHaveText("6");
  await add();
  await expect(page.getByText("Nothing was added. A stack holds 7, and yours already has 6.")).toBeVisible();
  await page.goto("/stack");
  await expect(page.getByTestId("stack-item")).toHaveCount(6);
});

test("words: open care rows from one file, no folds, and what is said is what is drawn", async ({ page }) => {
  for (const id of BEAD_IDS) expect(CARE[id].length, id).toBeGreaterThan(20);
  for (const p of PRODUCTS) expect(`${p.material} ${p.description}`, p.slug).not.toMatch(/spacer|small gold|small \{metal\}/);
  await open(page, "/product/marisol");
  await expect(page.locator("main details")).toHaveCount(0);
  await expect(page.getByTestId("care").locator("dt")).toHaveText(["Freshwater pearl, 5 mm", "14k gold-filled, 5 mm", "Stretch cord", "Shipping and returns"]);
  const pearl = "Put pearls on last, after perfume and cream, and wipe them after wearing.";
  await expect(page.getByTestId("care")).toContainText(pearl);
  await page.goto("/care");
  await expect(page.getByRole("main")).toContainText(pearl);
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveCount(5);
});

test("the end of the page: matching pieces from pairsWith, or no section at all", async ({ page }) => {
  test.setTimeout(120_000);
  for (const p of STACKABLE) {
    await page.goto(`/product/${p.slug}`);
    const names = wornWith(p).map((q) => q.name);
    await expect(page.getByRole("heading", { name: `Worn with ${p.name}` })).toHaveCount(names.length ? 1 : 0);
    await expect(page.getByTestId("related-card")).toHaveCount(names.length);
    for (const n of names) await expect(page.getByTestId("related-card").filter({ hasText: n })).toHaveCount(1);
    // Partner bracelets are named once.
    for (const slug of p.pairsWith) await expect(page.locator(`main a[href="/product/${slug}"], main a[href^="/product/${slug}?"]`), `${p.slug}: ${slug}`).toHaveCount(p.line && getProduct(slug)!.line === p.line ? 1 : 0);
  }
  await page.goto("/product/marisol");
  await expect(page.getByTestId("related-card")).toHaveText([/Marisol Choker.*from \$166/, /Perla Drops.*\$68/]);
});

test("necklaces, earrings and rings follow the same order, name above the picture on a phone", async ({ page, isMobile }) => {
  for (const p of PRODUCTS.filter((x) => x.category !== "bracelets")) {
    await open(page, `/product/${p.slug}`);
    const parts = [page.getByTestId("product-hero-image"), row(page), strip(page), page.getByTestId("product-description"), page.locator("[aria-labelledby=worn-with]")];
    const tops = [];
    for (const part of parts) tops.push((await box(part)).y);
    expect(tops, p.slug).toEqual([...tops].sort((a, b) => a - b));
    const name = await box(page.getByTestId("name")), pic = await box(parts[0]);
    if (isMobile) expect(name.y + name.height, p.slug).toBeLessThanOrEqual(pic.y);
    expect(pic.width, p.slug).toBe(await page.evaluate(() => document.documentElement.clientWidth));
    await expect(page.getByRole("button", { name: /close up/ })).toHaveCount(0);
    for (const o of optionsOf(p)) await expect(page.locator(`input[name=pdp-${o.id}]`)).toHaveCount(o.values.length);
  }
});

test("keyboard: every control on the page shows its focus and is never under the header, the picture or the bar", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  if (isMobile) await phone(page, 844);
  await live(page, "/product/aurelia");
  await page.getByTestId("name").evaluate((el) => { el.tabIndex = -1; el.focus(); });
  for (const key of ["Tab", "Shift+Tab"]) {
    let n = 0;
    for (; n < 40; n++) {
      await page.keyboard.press(key);
      const r = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement, shown = (el.matches("input[type=radio]") ? el.closest("label")! : el) as HTMLElement, b = shown.getBoundingClientRect(), s = getComputedStyle(shown), end = !el.closest("main");
        const at = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 60));
        return { end, name: el.ariaLabel || el.textContent || el.id, ring: s.outlineStyle !== "none", clear: !!at && (shown.contains(at) || at.contains(shown)), h: b.height };
      });
      if (r.end) break;
      expect(r.ring, `ring on ${r.name}`).toBe(true);
      expect(r.clear, `${key} to ${r.name}`).toBe(true);
      expect(r.h, r.name).toBeGreaterThanOrEqual(43.5);
    }
    expect(n).toBeGreaterThan(12);
    await page.waitForTimeout(100);
  }
});
