import { test, expect, type Page } from "@playwright/test";
import { IN_SHORT } from "../lib/care";

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("about: title, bench and first words fit the first screen, and words never lie on beads", async ({ page, isMobile }) => {
  for (const [width, height] of isMobile ? [[390, 844]] : [[1440, 900], [1024, 800], [1280, 900], [1920, 1080], [2560, 1440]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/about");
    const bench = page.getByTestId("bench");
    await expect(bench).toHaveJSProperty("complete", true);
    expect(await bench.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
    const at = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())!;
    const pic = await at(bench), title = await at(page.getByRole("heading", { level: 1 })), lead = await at(page.getByTestId("lead"));
    expect(lead.y + lead.height, `${width}`).toBeLessThanOrEqual(height);
    // Every row of the picture where the words stand is bare bench: no bead and no cord under the title or the lead.
    const dark = await bench.evaluate((img: HTMLImageElement, areas: number[][]) => {
      const box = img.getBoundingClientRect(), c = document.createElement("canvas"), g = c.getContext("2d")!;
      c.width = Math.round(box.width); c.height = Math.round(box.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      return areas.map(([x, y, w, h]) => {
        const top = Math.max(0, y), bottom = Math.min(c.height, y + h);
        if (bottom <= top) return 0;
        const d = g.getImageData(x, top, w, bottom - top).data;
        let n = 0;
        // Bench and shadow are grey; beads and cord are darker, or have a colour, or are lighter than the page.
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && (d[i] < 150 || Math.abs(d[i] - d[i + 2]) > 12 || d[i] > 233)) n++;
        return n;
      });
    }, [title, lead].map((b) => [b.x - pic.x, b.y - pic.y, b.width, b.height].map(Math.round)));
    expect(dark, `${width}`).toEqual([0, 0]);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  }
});

test("about: phones get their own view of the bench", async ({ page, isMobile }) => {
  await page.goto("/about");
  await expect.poll(() => page.getByTestId("bench").evaluate((i: HTMLImageElement) => i.currentSrc)).toContain(isMobile ? "/bench/phone-" : "/bench/desk-");
  await expect(page.getByAltText("Four strands side by side. The first is finished; the other three are still being strung.")).toBeVisible();
  // One picture with words for it; the beads are decoration. Nothing comes from another site.
  await expect(page.getByRole("main").getByRole("img")).toHaveCount(1);
  for (const src of await page.locator("main img").evaluateAll((a) => a.map((i) => (i as HTMLImageElement).src))) expect(src).toContain("/renders/");
});

test("about: every strand on the bench can be opened, and the materials say what /care says", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("main")).toContainText(IN_SHORT.gold);
  await expect(page.getByRole("main")).toContainText("not solid gold");
  await expect(page.getByRole("main")).toContainText("From 2 to 6 mm");
  for (const name of ["Aurelia", "Marisol", "Celeste Lapis", "Noir Onyx"]) {
    await page.goto("/about");
    await page.getByRole("main").getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  }
  const care = await (await page.request.get("/care")).text();
  expect(care).toContain("The layer is far thicker than ordinary plating, but it is not solid gold.");
});

test("about: the owner reads what is owned and what still costs money", async ({ page }) => {
  await page.goto("/about");
  const rows = page.getByTestId("owner-table").getByRole("row");
  await expect(rows).toHaveCount(5);
  await expect(rows.filter({ hasText: "Shop platform subscription" })).toContainText("None");
  await expect(rows.filter({ hasText: "Domain name and hosting" })).toContainText("Paid to the provider you choose");
  await expect(rows.filter({ hasText: "Card payments" })).toContainText("fee on each sale");
  // The band stands right above the footer.
  const gap = await page.evaluate(() => document.querySelector("footer")!.getBoundingClientRect().top - document.querySelector("main")!.getBoundingClientRect().bottom);
  expect(Math.abs(gap)).toBeLessThan(1);
});

test("about, gifts and contact: no WebGL, no errors, no missing picture, no sideways scroll, 44 px controls", async ({ page, isMobile }) => {
  test.skip(isMobile, "widths are set here");
  test.setTimeout(150_000);
  await page.addInitScript(() => {
    Object.assign(window, { gl: 0 });
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) { if (String(a[0]).startsWith("webgl")) (window as unknown as { gl: number }).gl++; return (get as (...x: unknown[]) => unknown).apply(this, a) as never; } as never;
  });
  const wrong: string[] = [];
  page.on("pageerror", (e) => wrong.push(`${page.url()} ${e.message}`));
  page.on("console", (m) => m.type() === "error" && wrong.push(`${page.url()} ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && wrong.push(`${r.status()} ${r.url()}`));
  for (const width of [320, 360, 390, 768, 1024, 1440, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    for (const address of ["/about", "/gifts", "/gifts?who=friend&size=classic", "/gifts/her-letter", "/contact", "/contact?about=several&piece=marisol"]) {
      await page.goto(address);
      expect(await overflow(page), `${address} ${width}`).toBeLessThanOrEqual(0);
      const small = await page.locator("main").evaluate((main) => [...main.querySelectorAll<HTMLElement>("a, button, select, input:not([type=radio]), textarea, label:has(input[type=radio])")]
        .filter((el) => el.offsetParent && Math.max(el.getBoundingClientRect().height, ...[...el.getClientRects()].map((r) => r.height)) < 43.5).map((el) => `${el.tagName} ${el.textContent?.slice(0, 30)} ${el.getBoundingClientRect().height}`));
      expect(small, `${address} ${width}`).toEqual([]);
      expect(await page.evaluate(() => (window as unknown as { gl: number }).gl), address).toBe(0);
    }
  }
  expect(wrong).toEqual([]);
});
