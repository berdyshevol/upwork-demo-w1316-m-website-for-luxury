import { gzipSync } from "node:zlib";
import { test, expect, type Page } from "@playwright/test";
import { STACKABLE } from "../lib/catalog";

// The live mandrel needs a graphics chip. Where there is none the page keeps its still pictures,
// so the tests that look at the live picture skip themselves; the fallback has tests of its own.
test.use({ launchOptions: { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } });

type Bead = { key: string; x: number; y: number; r: number; front: boolean };
type Engine = { drawn: number; beads(): Bead[]; free(): void };
type StageCanvas = HTMLCanvasElement & { stage: Engine };
const stage = (page: Page) => page.getByTestId("stage");
const drawn = (page: Page) => page.evaluate(() => (document.querySelector("canvas") as StageCanvas).stage.drawn);

async function live(page: Page, path: string) {
  await page.goto(path);
  await expect(stage(page)).not.toHaveAttribute("data-mode", "poster", { timeout: 20_000 });
  test.skip((await stage(page).getAttribute("data-mode")) === "still", "no graphics chip here");
}
/** Waits until the stage has drawn nothing for a while. */
async function rest(page: Page) {
  let last = -1;
  await expect.poll(async () => { const n = await drawn(page), same = n === last; last = n; return same; }, { intervals: [250], timeout: 15_000 }).toBe(true);
}
/** Compares two screenshots in the browser: mean difference per channel, 0 to 255. */
const difference = (page: Page, a: Buffer, b: Buffer) =>
  page.evaluate(async (urls) => {
    const [p, q] = await Promise.all(urls.map(async (u) => {
      const img = await createImageBitmap(await (await fetch(u)).blob()), c = new OffscreenCanvas(img.width, img.height), g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, img.width, img.height).data;
    }));
    let sum = 0;
    for (let i = 0; i < p.length; i++) sum += Math.abs(p[i] - q[i]);
    return p.length === q.length ? sum / p.length : 255;
  }, [a, b].map((x) => `data:image/png;base64,${x.toString("base64")}`));

test("the poster needs no JavaScript", async ({ browser, baseURL, viewport }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport, baseURL });
  const page = await ctx.newPage();
  for (const path of ["/", "/product/marisol", "/stack"]) {
    await page.goto(path);
    const img = stage(page).locator("img").first();
    await expect(img).toBeVisible();
    await expect(img).toHaveJSProperty("complete", true);
    expect((await img.boundingBox())!.height).toBeGreaterThan(300);
    await expect(page.getByTestId("reading")).toBeVisible();
  }
  await ctx.close();
});

test("home opens at 5 in and slides to 6 while beads run up, once a visit and never an empty cord", async ({ page }) => {
  await page.addInitScript(() => {
    const log: number[][] = [];
    Object.assign(window, { log });
    const look = () => {
      const s = (document.querySelector("canvas") as StageCanvas | null)?.stage;
      if (s?.drawn) { const b = s.beads(); log.push([b.length, Math.min(...["aurelia", "marisol", "solenne"].map((k) => b.filter((x) => x.key === k).length))]); }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await live(page, "/");
  await expect.poll(() => page.evaluate(() => (window as unknown as { log: number[][] }).log.at(-1)?.[0]), { timeout: 15_000 }).toBe(130);
  await rest(page);
  const log = await page.evaluate(() => (window as unknown as { log: number[][] }).log);
  expect(log[0][0]).toBe(122); // exactly the poster: Petite, 54 + 34 + 34
  expect(log.length).toBeGreaterThan(10);
  for (const [, least] of log) expect(least).toBeGreaterThanOrEqual(33); // no strand is ever unstrung
  await expect(page.getByTestId("reading")).toHaveText("6 in wrist: Classic, about 130 beads");
  await page.reload();
  await expect(stage(page).locator("img").first()).toHaveAttribute("srcset", /home-6/);
});

test("the live picture takes over from the poster without a jump", async ({ page, browser, baseURL, viewport, isMobile }) => {
  test.setTimeout(150_000);
  const opened = [{ name: "eleve-opened", value: "1", url: baseURL! }]; // the opening move has been seen: home starts at 6 in
  await page.context().addCookies(opened);
  // On a phone the stage of the home page is 300 to 380 px high, by the height of the screen.
  const views: [string, number][] = isMobile ? [["/", 660], ["/", 700], ["/", 740], ["/product/marisol", 844], ["/stack", 844]] : [["/", 900], ["/product/marisol", 900], ["/stack", 900]];
  const width = isMobile ? 390 : viewport!.width;
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile, baseURL });
  await ctx.addCookies(opened);
  const still = await ctx.newPage();
  await still.addInitScript(() => sessionStorage.setItem("eleve-still", "1")); // the poster, kept
  for (const [path, height] of views) {
    await page.setViewportSize({ width, height });
    await still.setViewportSize({ width, height });
    await live(page, path);
    await rest(page);
    if (isMobile && path === "/") expect((await stage(page).boundingBox())!.height).toBe(height - 360);
    // Buttons, words and the pointer aside, both must be the same photograph.
    const clean = "[data-testid=stage] > div, h1, [aria-label^=Save] { visibility: hidden } [data-testid=stage] picture, [data-testid=stage] canvas { transition: none !important }";
    await page.addStyleTag({ content: clean });
    const now = await stage(page).screenshot({ scale: "css" });
    await still.goto(path);
    await still.addStyleTag({ content: clean });
    await expect(still.getByTestId("stage").locator("img").first()).toHaveJSProperty("complete", true);
    const before = await stage(still).screenshot({ scale: "css" });
    expect(await difference(page, before, now), `${path} at ${height}`).toBeLessThan(2.5);
  }
  await ctx.close();
});

test("after a scroll to the footer and back the pearls have the light they started with", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the light follows the scroll only on a touch screen");
  await live(page, "/product/marisol");
  await rest(page);
  const before = await stage(page).screenshot({ scale: "css" });
  for (const y of [300, 900, 1e6, 700, 0]) { await page.evaluate((to) => scrollTo(0, to), y); await page.waitForTimeout(250); }
  await rest(page);
  expect(await difference(page, before, await stage(page).screenshot({ scale: "css" }))).toBeLessThan(0.5);
});

test("desktop: the mandrel leaves by the sides, never cut by the bottom, and clears the words", async ({ page, isMobile }) => {
  test.skip(isMobile, "one browser is enough");
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [path, wrists] of [["/", [40, 48, 56]], ["/product/sable-tigers-eye", [56]], ["/product/cordelia-initial", [56]], ["/stack?items=aurelia,marisol,celeste-lapis,aurelia,noir-onyx,luna-moonstone,solenne", [56]]] as const)
    for (const [width, height] of [[1024, 768], [1440, 900], [1920, 1080], [2560, 1440]]) {
      await page.setViewportSize({ width, height });
      await live(page, path);
      for (const e of wrists) {
        await page.getByTestId("wrist").fill(String(e));
        await rest(page);
        const words = await page.locator("h1, h1 + p, .pdp [data-testid=product-material]").evaluateAll((els) => els.flatMap((el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].filter((b) => b.width && getComputedStyle(el).display !== "none").map((b) => [b.left, b.right, b.bottom]); }));
        const hide = await page.addStyleTag({ content: "h1, h1 + p, .pdp [data-testid=product-material], [aria-label^=Save], [data-testid=stage] > div { visibility: hidden }" });
        const shot = (await stage(page).screenshot({ scale: "css" })).toString("base64"), top = (await stage(page).boundingBox())!.y;
        await hide.evaluate((el) => (el as HTMLElement).remove());
        const seen = await page.evaluate(async ([b64, words, top]) => {
          const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()), c = new OffscreenCanvas(img.width, img.height), g = c.getContext("2d")!, H = img.height;
          g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, img.width, H).data, dark = (x: number, y: number) => { const i = (y * img.width + x) * 4; return d[i] + d[i + 1] + d[i + 2] < 330; };
          const column = (x: number) => { let n = 0; for (let y = 0; y < H; y++) n += +dark(x, y); return n / H; };
          let bottom = 0, gap = 1e9;
          for (let x = 0; x < img.width; x++) bottom += +dark(x, H - 1);
          for (const [l, r, b] of words) for (let x = Math.floor(l); x < r; x += 2) { let y = Math.max(0, Math.round(b - top - 30)); while (y < H && !dark(x, y)) y++; gap = Math.min(gap, y - (b - top)); }
          return { left: column(1), right: column(img.width - 2), bottom, gap };
        }, [shot, words, top] as const);
        const where = `${path} ${width} px, wrist ${e}`;
        expect(seen.bottom, where).toBe(0);
        expect(seen.left, where).toBeGreaterThan(0.15);
        expect(seen.right, where).toBeGreaterThan(0.15);
        expect(seen.gap, where).toBeGreaterThan(0);
      }
    }
});

test("a resting stage draws nothing, and neither does one that is off screen or in a hidden tab", async ({ page }) => {
  await live(page, "/product/aurelia");
  await rest(page);
  const still = async () => { const n = await drawn(page); await page.waitForTimeout(1000); expect(await drawn(page)).toBe(n); };
  await still();
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); });
  await page.getByTestId("wrist").fill("50");
  await still();
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: false, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  await rest(page);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(400);
  const n = await drawn(page);
  await page.getByTestId("wrist").evaluate((el: HTMLInputElement) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, "56"); el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.waitForTimeout(1000);
  expect(await drawn(page)).toBe(n);
});

test("dragging sideways turns the scale; an upward swipe scrolls the page", async ({ page, isMobile }) => {
  await live(page, "/product/aurelia");
  await rest(page);
  const box = (await stage(page).boundingBox())!, x = box.x + box.width * 0.4, y = box.y + box.height * 0.5;
  const value = async () => Number(await page.getByTestId("wrist").inputValue());
  if (!isMobile) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 260, y + 4, { steps: 12 });
    await page.mouse.up();
    expect(await value()).toBeGreaterThan(48);
    return;
  }
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (dx: number, dy: number) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12 }] }); await page.waitForTimeout(16); }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(500);
  };
  await swipe(-100, 4);
  const w = await value();
  expect(w).toBeGreaterThan(48);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await swipe(3, -180);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(80);
  expect(await value()).toBe(w);
});

test("the strand never touches the words, in any bracelet at any size", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  if (isMobile) await page.setViewportSize({ width: 390, height: 844 });
  for (const p of STACKABLE) {
    await live(page, `/product/${p.slug}`);
    for (const e of [40, 48, 56]) {
      await page.getByTestId("wrist").fill(String(e));
      await rest(page);
      const gap = await page.evaluate(() => {
        const host = document.querySelector("[data-testid=stage]")!.getBoundingClientRect(), text = document.querySelector("[data-testid=product-material]")!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(document.querySelector("[data-testid=product-material]")!);
        const t = { ...text.toJSON(), right: range.getBoundingClientRect().right };
        return Math.min(...(document.querySelector("canvas") as StageCanvas).stage.beads().map((b) => {
          const x = host.left + b.x, y = host.top + b.y;
          return Math.hypot(Math.max(t.left - x, 0, x - t.right), Math.max(t.top - y, 0, y - t.bottom)) - b.r;
        }));
      });
      expect(gap, `${p.slug} at ${e}`).toBeGreaterThanOrEqual(12);
    }
  }
});

test("phone: name, picture, size, price, slider and button fit on the first screen", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.setViewportSize({ width: 390, height: 844 });
  for (const slug of ["aurelia", "marisol", "cordelia-initial", "verde-jade"]) {
    await page.goto(`/product/${slug}`);
    for (const el of [page.getByTestId("name"), stage(page), page.getByTestId("reading"), page.getByTestId("product-price"), page.getByTestId("wrist"), page.getByRole("button", { name: /^(Add to bag|Choose a letter)$/ }).first()]) {
      const b = (await el.boundingBox())!;
      expect(b.y, slug).toBeGreaterThan(0);
      expect(b.y + b.height, slug).toBeLessThanOrEqual(844);
    }
  }
});

test("both ends of the mandrel stay out of the picture at every width, wrist and distance", async ({ page, isMobile }) => {
  test.skip(isMobile, "one browser is enough");
  test.setTimeout(120_000);
  for (const width of [390, 768, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : Math.round(width * 0.6) });
    await live(page, "/product/aurelia");
    for (const near of [false, true]) {
      if (near) await page.getByRole("button", { name: "Look closer" }).click();
      for (const e of [40, 56]) {
        await page.getByTestId("wrist").fill(String(e));
        await rest(page);
        const shot = (await stage(page).screenshot({ scale: "css" })).toString("base64");
        const edges = await page.evaluate(async (b64) => {
          const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()), c = new OffscreenCanvas(img.width, img.height), g = c.getContext("2d")!;
          g.drawImage(img, 0, 0);
          return [1, img.width - 2].map((x) => { const d = g.getImageData(x, 0, 1, img.height).data; let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 240) dark++; return dark / img.height; });
        }, shot);
        for (const share of edges) expect(share, `${width} px, wrist ${e}, near ${near}`).toBeGreaterThan(0.15);
      }
    }
  }
});

test("no sideways overflow from 320 to 2560 px", async ({ page, isMobile }) => {
  test.skip(isMobile, "one browser is enough");
  test.setTimeout(120_000);
  for (const width of [320, 390, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ["/", "/product/sable-tigers-eye", "/stack?items=aurelia,marisol", "/stacks/pearl-hour", "/gifts", "/size-guide", "/shop"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}`).toBeLessThanOrEqual(0);
    }
  }
});

test("keyboard only: slider, metal, size, look closer, stretch, wear it with", async ({ page, isMobile }) => {
  await live(page, "/product/aurelia");
  const slider = page.getByTestId("wrist"), press = async (name: RegExp | string) => { const b = page.getByRole("button", { name }); await b.focus(); await page.keyboard.press("Enter"); };
  await slider.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "6 5/8 inches, size Extended");
  await page.getByRole("radio", { name: "14k gold-filled" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("product-material")).toContainText("rose");
  await press("Generous");
  await expect(page.getByTestId("reading")).toContainText("6¼ in wrist: Generous");
  await press("Look closer");
  if (!isMobile) await expect.poll(() => page.getByTestId("name").evaluate((el) => getComputedStyle(el.closest(".lg\\:absolute")!).opacity)).toBe("0");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Look closer" })).toBeVisible();
  await rest(page);
  const n = await drawn(page);
  await press("Stretch it");
  await page.waitForTimeout(300);
  expect(await drawn(page)).toBeGreaterThan(n);
  await press(/^Marisol/);
  await expect(page.getByRole("button", { name: /^Add 2 to bag/ }).first()).toBeVisible(); // a phone may show its bar by now
});

test("every control on the stage pages is at least 44 px high", async ({ page }) => {
  for (const path of ["/", "/product/cordelia-initial", "/stack?items=aurelia,marisol"]) {
    await page.goto(path);
    const small = await page.locator("main").evaluate((main) =>
      [...main.querySelectorAll<HTMLElement>("button, select, input[type=range], label:has(input[type=radio])")]
        .filter((el) => el.offsetParent && el.getBoundingClientRect().height < 43.5).map((el) => `${el.tagName} ${el.textContent?.slice(0, 30)} ${el.getBoundingClientRect().height}`));
    expect(small, path).toEqual([]);
  }
});

test("reduced motion: the finished strand at once, and every change in one step", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await live(page, "/");
  await page.waitForTimeout(300);
  const count = () => page.evaluate(() => (document.querySelector("canvas") as StageCanvas).stage.beads().length);
  expect(await count()).toBe(130);
  await rest(page);
  const n = await drawn(page);
  await page.getByTestId("wrist").fill("56");
  await expect.poll(count).toBe(149);
  expect((await drawn(page)) - n).toBeLessThanOrEqual(3);
  await page.goto("/product/aurelia");
  await expect(page.getByRole("button", { name: "Stretch it" })).toBeHidden();
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(page.getByTestId("cart-drawer")).toBeVisible();
});

const stillWorks = async (page: Page) => {
  await expect(stage(page)).toHaveAttribute("data-mode", "still", { timeout: 15_000 });
  await expect(page.getByTestId("drawn-note")).toContainText("The picture shows this piece alone, on a 6 in wrist");
  await page.getByTestId("wrist").fill("56");
  await expect(page.getByTestId("product-price")).toHaveText("$74");
  await page.getByRole("radio", { name: "sterling silver" }).check({ force: true });
  await expect(stage(page).locator("img").first()).toHaveAttribute("srcset", /aurelia-silver/);
  await expect(page.getByTestId("product-price")).toHaveText("$60");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(page.getByTestId("cart-drawer").getByTestId("cart-line")).toContainText("Sterling silver, Extended");
};

test("software rendering switches to stills within three seconds and the shop still works", async ({ playwright, baseURL }) => {
  const slow = await playwright.chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-sandbox"] });
  const page = await slow.newPage({ baseURL });
  await page.goto("/product/aurelia", { waitUntil: "load" });
  const t = Date.now();
  await expect(stage(page)).toHaveAttribute("data-mode", "still", { timeout: 15_000 });
  expect(Date.now() - t).toBeLessThan(process.env.DEMO_BASE_URL ? 3000 : 12_000);
  await stillWorks(page);
  await slow.close();
});

test("without WebGL2, and after a lost context, the picture stays and nothing throws", async ({ page, context }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await live(page, "/product/aurelia");
  await page.evaluate(() => (document.querySelector("canvas") as StageCanvas).stage.free());
  await stillWorks(page);
  const bare = await context.newPage();
  bare.on("pageerror", (e) => errors.push(e.message));
  await bare.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind === "webgl2" ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof get; });
  await bare.goto("/stack?items=aurelia,marisol");
  await expect(stage(bare)).toHaveAttribute("data-mode", "still", { timeout: 15_000 });
  await expect(stage(bare).locator("img[src*='/card/']")).toHaveCount(2);
  expect(errors).toEqual([]);
});

test("the stage code is one small chunk, and pages without a stage never ask for it", async ({ page }) => {
  const seen = new Map<string, number>();
  page.on("response", async (r) => {
    if (!r.url().includes(".js")) return;
    const body = await r.body().catch(() => Buffer.alloc(0));
    if (body.includes("uRing") || /WebGLRenderer|three\.module/.test(body.toString("latin1"))) seen.set(r.url(), gzipSync(body).length);
  });
  for (const path of ["/shop", "/cart", "/shop?q=pearl", "/product/aurelia-necklace", "/size-guide"]) { await page.goto(path); await page.waitForTimeout(1200); }
  expect([...seen]).toEqual([]);
  await page.goto("/product/aurelia");
  await expect(stage(page)).not.toHaveAttribute("data-mode", "poster", { timeout: 20_000 });
  if (process.env.DEMO_BASE_URL) { expect(seen.size).toBe(1); expect([...seen.values()][0]).toBeLessThanOrEqual(16 * 1024); }
});

test("frames: 58 a second while sliding, with the processor slowed four times", async ({ page, viewport }) => {
  test.skip(!process.env.DEMO_BASE_URL, "measured on the production build");
  const cdp = await page.context().newCDPSession(page);
  for (const [path, limit] of [["/", 17.5], ["/stack?items=aurelia,marisol,celeste-lapis,aurelia,noir-onyx,luna-moonstone,solenne", 20]] as const) {
    await page.setViewportSize({ width: viewport!.width < 700 ? 390 : 1440, height: viewport!.height });
    await live(page, path);
    await rest(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const gaps = await page.evaluate(async () => {
      const w = document.querySelector<HTMLInputElement>("[data-testid=wrist]")!, set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!, out: number[] = [];
      let last = 0, k = 0;
      const t0 = performance.now();
      await new Promise<void>((done) => {
        const tick = (t: number) => {
          if (last) out.push(t - last);
          last = t;
          set.call(w, String(Math.round(48 + 8 * Math.sin(k++ / 22))));
          w.dispatchEvent(new Event("input", { bubbles: true }));
          if (t - t0 < 5000) requestAnimationFrame(tick); else done();
        };
        requestAnimationFrame(tick);
      });
      return out.sort((a, b) => a - b);
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    expect(1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length), path).toBeGreaterThanOrEqual(58);
    expect(gaps[Math.floor(gaps.length * 0.95)], path).toBeLessThanOrEqual(limit);
  }
});
