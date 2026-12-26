import { test, expect, type Page } from "@playwright/test";
import { priceOf, getProduct, PRODUCTS } from "../lib/catalog";
import { POLICY } from "../lib/site";

test.use({ launchOptions: { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } });

const saveWrist = (page: Page, baseURL: string | undefined, value: number) => page.context().addCookies([{ name: "eleve-wrist", value: String(value), url: baseURL! }]);
const drawer = (page: Page) => page.getByTestId("cart-drawer");
const rows = (page: Page) => page.getByTestId("product-card");
const chooser = (page: Page) => page.getByTestId("stack-chooser");
const bottom = async (el: ReturnType<Page["locator"]>) => { const b = (await el.boundingBox())!; return b.y + b.height; };
/** Walks the whole page once, so pictures that wait for the reader are there. */
const walk = async (page: Page) => {
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
  await expect.poll(() => page.locator("main img").evaluateAll((a) => a.every((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
};

test("first screen: the mandrel, the reading, the slider and the button need no scrolling", async ({ page, isMobile }) => {
  const shop = page.getByRole("link", { name: "Shop in your size" });
  for (const [width, height] of isMobile ? [[390, 664], [390, 844]] : [[1440, 900], [1440, 800]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    for (const el of [page.getByTestId("stage"), page.getByTestId("reading"), page.getByTestId("wrist"), shop]) expect(await bottom(el), `${width} x ${height}`).toBeLessThanOrEqual(height);
    if (height > 800) expect(await bottom(page.getByTestId("drawn-note"))).toBeLessThanOrEqual(height);
  }
});

test("the slider and the buttons keep to the page margin, also at 320 px", async ({ page, isMobile }) => {
  for (const width of isMobile ? [320, 344, 360, 390] : [768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const margin = (await page.getByTestId("reading").boundingBox())!.x;
    for (const el of [page.getByTestId("wrist"), page.getByRole("link", { name: "Shop in your size" }), page.getByRole("region", { name: "Strung to your wrist" }).getByRole("link", { name: "Build a stack" })]) {
      const b = (await el.boundingBox())!;
      expect(b.x, `${width} px`).toBeGreaterThanOrEqual(margin - 1);
      expect(b.x + b.width, `${width} px`).toBeLessThanOrEqual(width - margin + 1);
    }
  }
});

test("a phone held sideways: the whole picture and the slider are on screen together, and work together", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  // The last two are what a phone browser leaves below its own bars.
  for (const [width, height] of [[844, 390], [932, 430], [740, 360], [667, 375], [568, 320], [844, 340]]) {
    const where = `${width} x ${height}`;
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const header = await bottom(page.getByRole("banner")), stage = (await page.getByTestId("stage").boundingBox())!, wrist = (await page.getByTestId("wrist").boundingBox())!;
    for (const el of [page.getByRole("heading", { level: 1 }), page.getByTestId("reading"), page.getByTestId("stage"), page.getByTestId("wrist")]) {
      expect((await el.boundingBox())!.y, where).toBeGreaterThanOrEqual(header - 1);
      expect(await bottom(el), where).toBeLessThanOrEqual(height);
    }
    expect(stage.height, where).toBeGreaterThanOrEqual(height * 0.6);
    for (const name of ["Shop in your size", "Build a stack"]) {
      const b = (await page.getByRole("region", { name: "Strung to your wrist" }).getByRole("link", { name }).boundingBox())!;
      expect(b.x + b.width <= stage.x || b.y >= stage.y + stage.height, `${where}: ${name} is not under the picture`).toBe(true);
    }
    expect(wrist.width, where).toBeGreaterThanOrEqual(240);
    expect(wrist.x + wrist.width <= stage.x || wrist.y >= stage.y + stage.height, `${where}: the slider stands beside the picture or below it`).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), where).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  await expect(page.getByTestId("stage")).toHaveAttribute("data-mode", "live", { timeout: 20_000 });
  // The strands are whole: no bead is cut by the top or the bottom of the picture, on the widest wrist either.
  for (const value of ["40", "56"]) {
    const before = await page.getByTestId("reading").innerText();
    await page.getByTestId("wrist").fill(value);
    await expect(page.getByTestId("reading")).not.toHaveText(before);
    await page.waitForTimeout(900);
    const out = await page.evaluate(() => {
      const c = document.querySelector("canvas") as HTMLCanvasElement & { stage: { beads(): { x: number; y: number; r: number }[] } };
      return c.stage.beads().filter((b) => b.y - b.r < 0 || b.y + b.r > c.clientHeight || b.x - b.r < 0 || b.x + b.r > c.clientWidth).length;
    });
    expect(out, `beads cut at ${value}`).toBe(0);
  }
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("the focus ring of the slider stays on the grip and off the numbers", async ({ page }) => {
  await page.goto("/");
  const slider = page.getByTestId("wrist"), scale = slider.locator("xpath=following-sibling::div");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const shots = async () => [await scale.screenshot(), await slider.screenshot()];
  const [numbers, bar] = await shots();
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByText("Your wrist").first()).toBeAttached(); // the page has settled
  const [after, ring] = await shots();
  expect(after.equals(numbers)).toBe(true);
  expect(ring.equals(bar)).toBe(false);
});

test("five loose strands in order of bead size, each one link with name, material and price", async ({ page }) => {
  await page.goto("/");
  await expect(rows(page)).toHaveCount(5);
  expect(await rows(page).getByTestId("product-name").allInnerTexts()).toEqual(["Aurelia", "Celeste Lapis", "Marisol", "Luna Moonstone", "Noir Onyx"]);
  for (const slug of ["aurelia", "celeste-lapis", "marisol", "luna-moonstone", "noir-onyx"]) {
    const row = page.locator(`main a[data-testid=product-card][href="/product/${slug}"]`);
    await expect(row.locator("a, button")).toHaveCount(0);
    await expect(row.getByTestId("product-material")).toHaveText(/\dmm/);
    const { price } = getProduct(slug)!;
    await expect(row.getByTestId("product-price")).toHaveText(`$${price}`);
    await expect(row.getByText("from")).toHaveCount(slug === "luna-moonstone" ? 0 : 1);
  }
  await expect(page.getByRole("link", { name: `All ${PRODUCTS.length} pieces` }).filter({ visible: true })).toHaveCount(1);
  await rows(page).nth(3).click();
  await expect(page).toHaveURL(/\/product\/luna-moonstone$/);
});

test("strand pictures run edge to edge and fade out before their own edge", async ({ page, isMobile }) => {
  for (const width of isMobile ? [390] : [1440, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await walk(page);
    const seen = await rows(page).locator("img").evaluateAll((imgs) => (imgs as HTMLImageElement[]).map((img) => {
      const b = img.getBoundingClientRect(), c = document.createElement("canvas"), g = c.getContext("2d")!;
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      g.drawImage(img, 0, 0, c.width, c.height);
      const edge = (y: number) => Math.max(...g.getImageData(0, y, c.width, 1).data.filter((_, i) => i % 4 === 3));
      return { left: b.left, width: b.width, edge: Math.max(edge(0), edge(c.height - 1)), src: img.currentSrc };
    }));
    expect(seen).toHaveLength(5);
    for (const s of seen) {
      expect(s.left).toBe(0);
      expect(s.width).toBe(width);
      expect(s.edge, s.src).toBeLessThanOrEqual(3); // of 255: nothing the eye can find
      expect(s.src).toContain(isMobile ? "-phone-" : "-desk-");
    }
  }
});

test("the saved wrist prices the strands, and says when a size is not made", async ({ page, baseURL }) => {
  await saveWrist(page, baseURL, 48);
  await page.goto("/");
  for (let i = 0; i < 5; i++) await expect(rows(page).nth(i).getByTestId("card-size")).toHaveText("Your size, Classic");
  await expect(rows(page).getByText("from")).toHaveCount(0);
  await expect(rows(page).first().getByTestId("product-price")).toHaveText("$68");
  // The slider on the first screen moves them all
  await page.getByTestId("wrist").first().fill("53");
  await expect(rows(page).first().getByTestId("card-size")).toHaveText("Your size, Extended");
  await expect(rows(page).first().getByTestId("product-price")).toHaveText(`$${priceOf(getProduct("aurelia")!, { size: "extended" })}`);
  await expect(rows(page).nth(3).getByTestId("card-size")).toHaveText("Not made in Extended");
});

test("stack chooser: arrow keys change picture, pieces, price and link together", async ({ page }) => {
  await page.goto("/");
  const c = chooser(page), radio = (name: string) => c.getByRole("radio", { name }), shown = c.locator("[data-testid=stack-picture] > div:not([aria-hidden=true]) img");
  await c.scrollIntoViewIfNeeded();
  await expect(c.getByRole("button", { name: "Add these 5 to bag, $350" })).toBeVisible();
  await expect(shown).toHaveAttribute("alt", /Signature Five/);
  await radio("The Signature Five").focus();
  await page.keyboard.press("ArrowDown");
  await expect(radio("Pearl Hour")).toBeChecked();
  await expect(shown).toHaveAttribute("alt", /Pearl Hour/);
  await expect(c.getByTestId("stack-pieces")).toHaveText("Marisol, Aurelia, Luna Moonstone");
  await expect(c.getByRole("button", { name: "Add these 3 to bag, $240" })).toBeVisible();
  await expect(c.getByRole("link", { name: "See the stack" })).toHaveAttribute("href", "/stacks/pearl-hour");
  // Marked by an underline as well as by colour
  const line = (name: string) => c.locator("label", { hasText: name }).evaluate((el) => getComputedStyle(el).textDecorationColor);
  await expect.poll(() => line("Pearl Hour")).toBe("rgb(20, 33, 30)");
  expect(await line("Olive Grove")).toBe("rgba(0, 0, 0, 0)");
});

test("stack chooser: a saved wrist adds the whole stack in that size, in one press", async ({ page, baseURL }) => {
  await saveWrist(page, baseURL, 48);
  await page.goto("/");
  await chooser(page).locator("label", { hasText: "Pearl Hour" }).click();
  await chooser(page).getByRole("button", { name: "Add these 3 to bag, $240" }).click();
  await expect(drawer(page).getByTestId("cart-line")).toHaveCount(3);
  for (const name of ["Marisol", "Aurelia", "Luna Moonstone"]) await expect(drawer(page).getByTestId("cart-line").filter({ hasText: name })).toContainText("Classic");
  await expect(drawer(page).getByTestId("cart-subtotal")).toHaveText("$240");
});

test("a piece that is not made in the visitor's size is named and left out, everywhere", async ({ page, baseURL }) => {
  await saveWrist(page, baseURL, 53);
  await page.goto("/");
  await chooser(page).locator("label", { hasText: "Pearl Hour" }).click();
  await expect(chooser(page).getByTestId("stack-missing")).toHaveText("Luna Moonstone is not made in Extended.");
  await chooser(page).getByRole("button", { name: "Add 2 of 3 to bag, $166" }).click();
  await expect(drawer(page).getByTestId("cart-line")).toHaveCount(2);
  await expect(drawer(page).getByTestId("cart-subtotal")).toHaveText("$166");
  await expect(drawer(page).getByTestId("cart-line").filter({ hasText: "Luna Moonstone" })).toHaveCount(0);

  await page.goto("/stacks");
  const card = page.getByTestId("bundle-card").filter({ hasText: "Pearl Hour" });
  await expect(card).toContainText("$166");
  await expect(card).toContainText("2 of 3 made in Extended");
  await card.click();
  await expect(page.getByTestId("bundle-piece")).toHaveCount(3);
  await expect(page.getByTestId("piece-note")).toHaveText("Luna Moonstone is not made in Extended.");
  await expect(page.getByTestId("bundle-total")).toHaveText("$166");
  await expect(page.getByRole("button", { name: "Add 2 of 3 to bag, $166" })).toBeEnabled();
  // The visitor may still take it in a size of their own choosing, or size the whole set again
  await page.getByLabel("Size for piece 3, Luna Moonstone").selectOption("generous");
  await expect(page.getByTestId("bundle-total")).toHaveText("$254");
  await page.getByLabel("Size for every bracelet").selectOption("extended");
  await expect(page.getByTestId("bundle-total")).toHaveText("$166");
  await page.getByLabel("Size for every bracelet").selectOption("classic");
  await expect(page.getByTestId("piece-note")).toHaveCount(0);
  await expect(page.getByTestId("bundle-total")).toHaveText("$240");
});

test("stack chooser: with no saved wrist the button asks for one, saves it and adds", async ({ page }) => {
  await page.goto("/");
  await chooser(page).getByRole("button", { name: /^Add these 5/ }).click();
  const dialog = page.getByRole("dialog", { name: "Your wrist" });
  await expect(dialog.getByTestId("dialog-size")).toHaveText("6 in wrist: Classic");
  await dialog.getByTestId("wrist").fill("44");
  await expect(dialog.getByTestId("dialog-size")).toHaveText("5½ in wrist: Petite");
  await dialog.getByRole("button", { name: /^Add 5 to bag/ }).click();
  await expect(drawer(page).getByTestId("cart-line").filter({ hasText: "Aurelia" })).toContainText("Petite");
  await expect(page.getByTestId("cart-count")).toHaveText("5");
  await page.reload();
  await expect(page.getByTestId("reading")).toContainText("5½ in wrist: Petite");
});

test("one canvas, our own pictures only, and nothing moves by itself below the stage", async ({ page }) => {
  await page.goto("/");
  await walk(page);
  expect(await page.locator("canvas").count()).toBeLessThanOrEqual(1);
  const sources = await page.locator("main img").evaluateAll((a) => a.map((i) => new URL((i as HTMLImageElement).currentSrc).pathname));
  expect(sources.filter((s) => !s.startsWith("/renders/"))).toEqual([]);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("necklace, earrings and ring are pictured at their true relative size", async ({ page }) => {
  await page.goto("/");
  const wide = await page.getByTestId("family-picture").evaluateAll((a) => a.map((el) => el.getBoundingClientRect().width));
  expect(wide).toHaveLength(3);
  for (const [i, mm] of [178, 82, 38].entries()) { expect(wide[i] / wide[0]).toBeGreaterThan((mm / 178) * 0.9); expect(wide[i] / wide[0]).toBeLessThan((mm / 178) * 1.1); }
});

test("header: no bar above it, its height, the hairline after scrolling, and quiet numbers", async ({ page, isMobile }) => {
  for (const path of ["/", "/shop", "/faq"]) {
    await page.goto(path);
    const box = (await page.locator("header").boundingBox())!;
    expect([box.y, box.height]).toEqual([0, isMobile ? 56 : 64]);
  }
  const line = () => page.locator("header").evaluate((el) => getComputedStyle(el).borderBottomColor);
  expect(await line()).toBe("rgb(227, 229, 227)");
  await page.evaluate(() => scrollTo(0, 200));
  await expect.poll(line).toBe("rgb(185, 192, 188)");
  expect((await page.locator("header").boundingBox())!.height).toBe(isMobile ? 56 : 64);
  const badge = page.getByTestId("cart-count");
  await expect(badge).toHaveText("0");
  expect((await badge.boundingBox())!.width).toBeLessThanOrEqual(1);
  if (!isMobile) { await expect(page.getByTestId("stack-count")).toHaveText("0"); expect((await page.getByTestId("stack-count").boundingBox())!.width).toBeLessThanOrEqual(1); }
  // The facts of the old bar are on the home page and in the footer, from the one policy.
  const facts = `Free standard shipping from $${POLICY.freeShippingFrom}, returns within ${POLICY.returnDays} days`;
  await expect(page.locator("footer")).toContainText(facts);
  await page.goto("/");
  await expect(page.locator("main")).toContainText(facts);
});

test("header: every link of the menu is there from 1024 px on, with air around the name", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop navigation");
  await page.goto("/stack?items=aurelia,marisol,celeste-lapis"); // the widest it gets: a number beside Build a stack
  await expect(page.getByTestId("stack-count")).toHaveText("3");
  for (const width of [1024, 1100, 1279, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const about = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" });
    await expect(about).toBeVisible();
    const a = (await about.boundingBox())!, name = (await page.getByRole("link", { name: /home$/ }).first().boundingBox())!;
    expect(name.x - (a.x + a.width), `${width} px`).toBeGreaterThanOrEqual(32);
    expect(Math.abs(name.x + name.width / 2 - width / 2), `${width} px: the name stays in the middle`).toBeLessThanOrEqual(1);
  }
});

test("navigation marks the current section and closes the Shop menu with Escape", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop navigation");
  const nav = page.getByRole("navigation", { name: "Main" }), current = nav.locator("[aria-current=page]");
  for (const [path, name] of [["/shop/rings", "Shop"], ["/product/aurelia", "Shop"], ["/stacks/pearl-hour", "Stacks"], ["/stack", "Build a stack"], ["/gifts", "Gifts"], ["/about", "About"]]) {
    await page.goto(path);
    await expect(current).toHaveCount(1);
    await expect(current).toContainText(name);
  }
  const shop = page.getByRole("button", { name: "Shop", exact: true });
  await shop.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#shop-menu").getByRole("link", { name: /The Signature Five/ })).toBeVisible();
  for (const name of ["Gold-filled", "Sterling silver", "Pearl", "Natural stone"]) await expect(page.locator("#shop-menu").getByRole("link", { name, exact: true }).locator("img")).toHaveJSProperty("complete", true);
  await page.keyboard.press("Escape");
  await expect(page.locator("#shop-menu")).toBeHidden();
  await expect(shop).toBeFocused();
});

test("the saved wrist reads the same in the menu and the footer", async ({ page, baseURL, isMobile }) => {
  await page.goto("/shop");
  await expect(page.locator("footer").getByRole("link", { name: "Find your wrist size" })).toHaveAttribute("href", "/size-guide");
  await saveWrist(page, baseURL, 48);
  await page.reload();
  const says = async (where: ReturnType<Page["locator"]>) => {
    await expect(where.getByTestId("wrist-line")).toContainText("Your wrist: 6 in, Classic");
    await expect(where.getByRole("link", { name: /^Change/ })).toHaveAttribute("href", "/size-guide");
  };
  await says(page.locator("footer"));
  await page.getByRole("button", { name: isMobile ? "Open menu" : "Shop", exact: true }).click();
  await says(isMobile ? page.getByRole("dialog") : page.locator("#shop-menu"));
});

test("phone footer: short, with links a thumb can hit", async ({ page, baseURL, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.setViewportSize({ width: 390, height: 844 });
  for (const wrist of [0, 48, 56]) {
    if (wrist) await saveWrist(page, baseURL, wrist);
    await page.goto("/faq");
    expect((await page.locator("footer").boundingBox())!.height, String(wrist)).toBeLessThan(650);
    const small = await page.locator("footer a").evaluateAll((a) => a.filter((el) => el.getBoundingClientRect().height < 43.5).map((el) => el.textContent));
    expect(small).toEqual([]);
  }
});

test("cards: Add is easy to hit and level across every row", async ({ page, baseURL }) => {
  for (const wrist of [0, 40]) {
    if (wrist) await saveWrist(page, baseURL, wrist);
    await page.goto("/shop/bracelets");
    const seen = await page.getByRole("button", { name: /^Quick add / }).evaluateAll((all) => all.map((b) => { const r = b.getBoundingClientRect(); return { card: Math.round(b.closest("article")!.getBoundingClientRect().top), y: Math.round(r.top), h: r.height, text: b.textContent, line: getComputedStyle(b).textDecorationLine }; }));
    expect(seen.length).toBeGreaterThan(10);
    for (const b of seen) {
      expect(b).toMatchObject({ text: "Add", line: "underline" });
      expect(b.h).toBeGreaterThanOrEqual(44);
      expect(b.y).toBe(seen.find((o) => o.card === b.card)!.y);
    }
  }
});

test("gifts are not sized by the visitor's own wrist, and always ask", async ({ page, baseURL }) => {
  await page.goto("/gifts");
  const words = () => rows(page).allInnerTexts(), before = await words();
  await saveWrist(page, baseURL, 56);
  await page.reload();
  expect(await words()).toEqual(before);
  const marisol = rows(page).filter({ hasText: "Marisol" }).first();
  await expect(marisol).toContainText("from $84");
  await marisol.getByRole("button", { name: "Quick add Marisol" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Which size?")).toBeVisible();
  await expect(dialog.locator("input:checked")).toHaveCount(0);
  await dialog.getByText("Classic", { exact: true }).click();
  await dialog.getByRole("button", { name: "Add to bag, $84" }).click();
  await expect(page.getByTestId("bag-bar")).toContainText("Marisol, Classic");
  await page.getByRole("button", { name: /^View bag/ }).click();
  await expect(drawer(page).getByTestId("cart-line")).toContainText("Classic");
  expect((await page.context().cookies()).find((c) => c.name === "eleve-wrist")?.value).toBe("56");
});

test("type and colour: nothing under 14 px, no words in the border grey, no gold in the page", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  for (const path of ["/", "/shop", "/product/aurelia", "/product/perla-drops", "/stack?items=aurelia,marisol", "/stacks", "/stacks/pearl-hour", "/gifts", "/size-guide", "/cart", "/checkout", "/about", "/faq", "/contact", "/settings", "/wishlist"]) {
    await page.goto(path);
    if (path === "/" && !isMobile) await page.getByRole("button", { name: "Shop", exact: true }).click();
    const bad = await page.evaluate(() => {
      const out: string[] = [], gold = (c: string) => { const m = c.match(/\d+(\.\d+)?/g)?.map(Number); return !!m && (m[3] ?? 1) > 0 && m[0] - m[2] > 40 && m[1] > 90; };
      for (const el of document.querySelectorAll<HTMLElement>("body *")) {
        const s = getComputedStyle(el), text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
        if (!el.offsetParent && s.position !== "fixed") continue;
        if (text && parseFloat(s.fontSize) < 14) out.push(`${s.fontSize} ${el.textContent!.slice(0, 30)}`);
        if (text && s.color === "rgb(116, 128, 123)") out.push(`edge ${el.textContent!.slice(0, 30)}`);
        if ((text && gold(s.color)) || gold(s.backgroundColor) || (parseFloat(s.borderTopWidth) && gold(s.borderTopColor))) out.push(`gold ${el.tagName} ${el.className}`);
      }
      return out;
    });
    expect(bad, path).toEqual([]);
  }
});

test("without JavaScript home still shows the poster, five strands and four stacks", async ({ browser, baseURL, viewport }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByTestId("stage").locator("img").first()).toBeVisible();
  await expect(rows(page)).toHaveCount(5);
  for (let i = 0; i < 5; i++) { await rows(page).nth(i).scrollIntoViewIfNeeded(); await expect(rows(page).nth(i).locator("img")).toBeVisible(); }
  for (const slug of ["signature-five", "pearl-hour", "olive-grove", "after-dark"]) await expect(chooser(page).locator(`a[href="/stacks/${slug}"]`).filter({ visible: true })).toHaveCount(1);
  await expect(chooser(page).getByRole("button")).toHaveCount(0);
  await ctx.close();
});

test("reduced motion: the stack picture changes at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await chooser(page).scrollIntoViewIfNeeded();
  await chooser(page).locator("label", { hasText: "After Dark" }).click();
  const seconds = await chooser(page).locator("[data-testid=stack-picture] > div").evaluateAll((a) => a.map((el) => parseFloat(getComputedStyle(el).transitionDuration)));
  expect(Math.max(...seconds)).toBeLessThan(0.001);
});

test("first load of home on a phone stays light and still, and phones never fetch the 1600 px files", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page), asked: string[] = [];
  let bytes = 0;
  await cdp.send("Network.enable");
  cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  page.on("request", (r) => asked.push(r.url()));
  await page.addInitScript(() => { Object.assign(window, { moved: 0 }); new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) (window as unknown as { moved: number }).moved += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  await page.goto("/");
  await page.waitForTimeout(4000);
  if (process.env.DEMO_BASE_URL) expect(bytes).toBeLessThan(500 * 1024);
  await walk(page);
  for (const s of ["Pearl Hour", "Olive Grove", "After Dark"]) await chooser(page).locator("label", { hasText: s }).click();
  await page.waitForTimeout(500);
  expect(asked.filter((u) => u.includes("-1600"))).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { moved: number }).moved)).toBeLessThan(0.05);
});
