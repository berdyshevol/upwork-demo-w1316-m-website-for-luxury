import fs from "node:fs";
import path from "node:path";
import { test, expect, type Page } from "@playwright/test";
import { BEADS, BEAD_IDS } from "../lib/beads";
import { BUNDLES } from "../lib/bundles";
import { getProduct, isAvailable, makeRef, optionsOf, priceOf, PRODUCTS, STACKABLE } from "../lib/catalog";
import { LOOKS } from "../components/mandrel/looks";
import { beadSrc, benchSrcSet, bigSetSrcSet, LARGE_BEADS, largeBeadSrcSet, leadSrcSet, LINES, lineSrcSet, LOOSE_STRANDS, macroSrcSet, MENU_LINES, pictureId, pieceSrcSet, setSrcSet, stagePicture, stageSrcSet } from "../lib/renders";
import { beadCount, cleanWrist, fitFor, sizeOfWrist, startWrist, WRIST } from "../lib/wrist";
import { sizeForWrist } from "../lib/options";

const drawer = (page: Page) => page.getByTestId("cart-drawer");
const slide = (page: Page, eighths: number) => page.getByTestId("wrist").fill(String(eighths));
const reading = (page: Page) => page.getByTestId("reading");
const eighths = Array.from({ length: WRIST.max - WRIST.min + 1 }, (_, i) => WRIST.min + i);
const saveWrist = (page: Page, baseURL: string | undefined, value: string) => page.context().addCookies([{ name: "eleve-wrist", value, url: baseURL! }]);

test("size table: every wrist gets its size, or the smallest one that is large enough", () => {
  for (const p of STACKABLE)
    for (const e of eighths) {
      const wanted = sizeForWrist(e / 8)!, fit = fitFor(p, e), offered = p.options.size as string[];
      expect(sizeOfWrist(e)).toBe(wanted);
      if (offered.includes(wanted.id)) expect(fit).toMatchObject({ size: wanted.id, loose: false, note: "" });
      else if (fit.size) { expect(fit.inside).toBeGreaterThan(wanted.inside); expect(fit.note).toContain("a loose fit"); }
      else expect(fit.note).toContain(`Not made in ${wanted.label}`);
    }
  const onyx = getProduct("noir-onyx")!, heishi = getProduct("ivory-heishi")!;
  expect(fitFor(onyx, 40).note).toBe("Classic, a loose fit. This design is not made in Petite.");
  expect(fitFor(heishi, 56).size).toBeNull();
  expect(beadCount(getProduct("aurelia")!, 6.5)).toBe(58);
  expect(beadCount(getProduct("aurelia")!, 7.5)).toBe(67);
});

test("saved wrist: only a whole eighth on the scale counts, and a size in the address wins", () => {
  for (const bad of [undefined, null, "", "abc", "4", "39", "57", "48.5", "1e1", "%7B", "480"]) expect(cleanWrist(bad), String(bad)).toBeNull();
  expect(cleanWrist("51")).toBe(51);
  const p = getProduct("aurelia")!;
  expect(startWrist(p, null)).toBe(48);
  expect(startWrist(p, 56)).toBe(56);
  expect(startWrist(p, 41, "petite")).toBe(41);
  expect(startWrist(p, 56, "petite")).toBe(42);
});

test("every bracelet, metal and eighth of an inch: size, stock and price on the page are the catalogue's", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the same page and the same arithmetic");
  test.setTimeout(180_000);
  for (const p of STACKABLE) {
    await page.goto(`/product/${p.slug}${p.options.initial ? "?initial=A" : ""}`);
    await slide(page, 44);
    await expect(reading(page)).toContainText("5½ in wrist"); // hydrated
    for (const finish of optionsOf(p).find((o) => o.id === "finish")?.values.map((v) => v.id) ?? [undefined]) {
      if (finish) await page.locator(`input[name="pdp-finish"][value="${finish}"]`).check({ force: true });
      const seen = await page.evaluate(async (list) => {
        const input = document.querySelector<HTMLInputElement>("[data-testid=wrist]")!, set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        const text = (id: string) => document.querySelector(`[data-testid=${id}]`)?.textContent ?? "";
        const out = [];
        for (const e of list) {
          set.call(input, String(e));
          input.dispatchEvent(new Event("input", { bubbles: true }));
          await new Promise((r) => setTimeout(r, 0));
          const buy = [...document.querySelectorAll("button")].find((b) => /^(Add to bag|Sold out|Not made in)/.test(b.textContent ?? ""))!;
          out.push({ reading: text("reading"), price: text("product-price"), buy: buy.textContent, off: buy.disabled, query: location.search });
        }
        return out;
      }, eighths);
      eighths.forEach((e, i) => {
        const fit = fitFor(p, e), sel = { finish, size: fit.size ?? p.options.size!.at(-1) }, where = `${p.slug} ${finish} ${e}`;
        expect(seen[i].reading, where).toContain(`wrist: ${fit.label}, about ${beadCount(p, fit.inside)} ${p.strand.shape ? "discs" : "beads"}`);
        expect(seen[i].price, where).toBe(`$${priceOf(p, sel)}`);
        expect(seen[i].buy, where).toBe(fit.size === null ? `Not made in ${fit.wanted.label}` : isAvailable(p, sel) ? "Add to bag" : "Sold out");
        expect(seen[i].off, where).toBe(fit.size === null || !isAvailable(p, sel));
      });
    }
  }
});

test("Aurelia from 6 to 7 in: size, bead count, price and the bag all move together", async ({ page }) => {
  await page.goto("/product/aurelia");
  await expect(reading(page)).toHaveText("6 in wrist: Classic, about 58 beads");
  await expect(page.getByTestId("product-price")).toHaveText("$68");
  await slide(page, 56);
  await expect(reading(page)).toHaveText("7 in wrist: Extended, about 67 beads");
  await expect(page.getByTestId("product-price")).toHaveText("$74");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(drawer(page).getByTestId("cart-line")).toContainText("Extended");
  await expect(drawer(page).getByTestId("line-total")).toHaveText("$74");
});

test("the wrist is remembered: reload, other bracelets, quick add, size guide", async ({ page }) => {
  await page.goto("/product/aurelia");
  await expect(page.getByRole("main").getByText("Your wrist")).toHaveCount(0); // nobody has said so yet
  await slide(page, 53);
  await expect(page.getByRole("main").getByText("Your wrist")).toBeVisible();
  await page.goto("/product/solenne");
  await expect(reading(page)).toContainText("6⅝ in wrist: Extended");
  await expect(page.getByTestId("wrist")).toHaveAttribute("aria-valuetext", "6 5/8 inches, size Extended");
  await page.goto("/size-guide");
  await expect(page.getByTestId("size-advice")).toHaveText("6⅝ in wrist: Extended");
  await page.goto("/shop/bracelets");
  await expect(page.getByTestId("count-line")).toContainText(/priced for your 6⅝ in wrist|your size/);
  await expect(page.getByTestId("product-price").first()).toHaveText("$74");
  await expect(page.getByTestId("product-card").filter({ hasText: "Ivory Heishi" })).toContainText("Not made in Extended");
  await page.getByRole("button", { name: "Quick add Aurelia in Extended" }).click();
  await page.getByRole("button", { name: /^View bag/ }).click();
  await expect(drawer(page).getByTestId("cart-line")).toContainText("Extended");
  // The server knows it too: the first HTML already shows the size
  expect(await (await page.request.get("/product/aurelia")).text()).toContain("6⅝");
});

test("a broken wrist cookie is no wrist, and the address beats the cookie", async ({ page, baseURL }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const bad of ["banana", "9999", "%E0%A4%A", "-1"]) {
    await saveWrist(page, baseURL, bad);
    await page.goto("/product/aurelia");
    await expect(reading(page)).toContainText("6 in wrist: Classic");
  }
  await saveWrist(page, baseURL, "56");
  await page.goto("/product/aurelia?size=petite");
  await expect(reading(page)).toContainText("5¼ in wrist: Petite");
  expect(errors).toEqual([]);
});

test("a size that is not made says so, and size buttons move the wrist", async ({ page }) => {
  await page.goto("/product/noir-onyx");
  await slide(page, 40);
  await expect(page.getByTestId("fit-note")).toHaveText("Classic, a loose fit. This design is not made in Petite.");
  await expect(page.getByRole("button", { name: /^Petite/ })).toBeDisabled();
  await page.getByRole("button", { name: "Extended", exact: true }).click();
  await expect(reading(page)).toContainText("6¾ in wrist: Extended");
  await page.goto("/product/ivory-heishi");
  await slide(page, 56);
  await expect(page.getByRole("button", { name: "Not made in Extended" }).first()).toBeDisabled();
});

test("wear it with: the second piece joins the button, the price and the bag", async ({ page }) => {
  await page.goto("/product/aurelia");
  await page.getByRole("button", { name: /^Marisol/ }).click();
  await page.getByRole("button", { name: "Add 2 to bag, $152" }).click();
  await expect(drawer(page).getByTestId("cart-line")).toHaveCount(2);
  await expect(drawer(page).getByTestId("cart-subtotal")).toHaveText("$152");
  await page.goto("/product/marisol");
  await slide(page, 56);
  const luna = page.getByRole("button", { name: /^Luna Moonstone/ });
  await expect(luna).toBeDisabled();
  await expect(luna).toContainText("Not made in Extended");
});

test("add to bag is instant, two fast clicks add two, and a reload in between loses nothing", async ({ page }) => {
  await page.goto("/product/aurelia");
  await slide(page, 48);
  const took = await page.evaluate(async () => {
    const buy = [...document.querySelectorAll("button")].find((b) => b.textContent === "Add to bag")!, t = performance.now();
    buy.click();
    buy.click();
    while (document.querySelector("[data-testid=cart-count]")!.textContent !== "2" || ![...document.querySelectorAll("[role=status]")].some((s) => s.textContent!.includes("Aurelia added to your bag"))) {
      if (performance.now() - t > 3000) break;
      await new Promise((r) => requestAnimationFrame(r));
    }
    return performance.now() - t;
  });
  expect(took).toBeLessThan(process.env.DEMO_BASE_URL ? 100 : 600); // the development build is slower
  await page.reload();
  await expect(page.getByTestId("cart-count")).toHaveText("2");
});

test("stack: the wrist sizes every strand, an eighth is refused, and removal can be undone", async ({ page }) => {
  await page.goto("/stack");
  for (const name of ["Aurelia", "Marisol", "Noir Onyx"]) await page.getByRole("button", { name: `Add ${name} to stack` }).click();
  await expect(page.getByTestId("stack-item")).toHaveCount(3);
  await slide(page, 40);
  await expect(page.getByTestId("stack-item").nth(2)).toContainText("Classic, a loose fit");
  await expect(page.getByTestId("share-link")).toHaveValue(/items=aurelia~petite,marisol~petite,noir-onyx$/);
  await slide(page, 56);
  await expect(page.getByTestId("stack-total")).toHaveText("$230");
  await page.getByRole("button", { name: "Remove Marisol from stack" }).click();
  await expect(page.getByTestId("stack-item")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("stack-item").nth(1)).toContainText("Marisol");
  await page.reload();
  await expect(page.getByTestId("stack-total")).toHaveText("$230");
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Add Aurelia to stack" }).click();
  await expect(page.getByTestId("stack-item")).toHaveCount(7);
  await page.getByRole("button", { name: "Add Aurelia to stack" }).click();
  await expect(page.getByTestId("stack-item")).toHaveCount(7);
  await expect(page.getByText("The mandrel holds 7 strands.").first()).toBeVisible();
  await page.getByRole("button", { name: /^Add these 7 to bag, \$526/ }).click();
  await expect(page.getByTestId("cart-count")).toHaveText("7");
});

test("every bead has a material, and every picture the shop can ask for is committed", () => {
  expect(Object.keys(LOOKS).sort()).toEqual(Object.keys(BEADS).sort());
  const files = new Set<string>();
  const add = (srcSet: string) => srcSet.split(", ").forEach((s) => files.add(s.split(" ")[0]));
  for (const p of PRODUCTS)
    for (const finish of optionsOf(p).find((o) => o.id === "finish")?.values ?? [undefined])
      for (const letter of optionsOf(p).find((o) => o.id === "initial")?.values ?? [undefined]) {
        const sel = { finish: finish?.id, initial: letter?.id };
        expect(makeRef(p, sel)).toBeTruthy();
        add(leadSrcSet(p, sel)); // the card sizes, and the large one for a piece shown alone
        if (p.category === "bracelets") { add(stageSrcSet(stagePicture(p, sel), "phone")); add(stageSrcSet(stagePicture(p, sel), "desk")); }
        for (const view of ["desk", "phone"] as const) add(macroSrcSet(p, sel, view));
        if (p.category === "bracelets" && !p.options.initial) add(pieceSrcSet(p, sel)); // beside another one, and in the bag
      }
  for (const id of BEAD_IDS) files.add(beadSrc(id));
  for (const id of LARGE_BEADS) add(largeBeadSrcSet(id)); // the three on the about page
  for (const view of ["desk", "phone"] as const) add(benchSrcSet(view));
  for (const b of BUNDLES) add(b.kind === "stack" ? bigSetSrcSet(b.slug) : setSrcSet(b.slug));
  for (const slug of LOOSE_STRANDS) for (const view of ["desk", "phone"] as const) { expect(LINES[view].widths).toHaveLength(2); add(lineSrcSet(pictureId(getProduct(slug)!), view)); }
  for (const id of Object.values(MENU_LINES)) add(lineSrcSet(id, "crop"));
  for (const id of ["home-5", "home-6", "bare"]) { add(stageSrcSet({ id }, "phone")); add(stageSrcSet({ id }, "desk")); }
  const missing = [...files].filter((f) => !fs.existsSync(path.join(__dirname, "../public", f)));
  expect(missing).toEqual([]);
  for (const f of files) if (f.includes("/stage/") && f.includes("-phone-")) expect(fs.statSync(path.join(__dirname, "../public", f)).size, f).toBeLessThan(90_000);
  // The bench of the about page is the first thing it shows.
  for (const [f, most] of [["phone-1170", 100], ["phone-780", 60], ["desk-1440", 160], ["desk-2400", 320]] as const) expect(fs.statSync(path.join(__dirname, `../public/renders/bench/${f}.webp`)).size, f).toBeLessThanOrEqual(most * 1000);
  // The enlarged strips and the short partner strands: light one by one, and light together.
  const size = (f: string) => fs.statSync(path.join(__dirname, "../public", f)).size, fresh = [...files].filter((f) => f.includes("/macro/") || f.includes("-piece-"));
  for (const f of fresh) expect(size(f), f).toBeLessThanOrEqual((f.includes("-desk-") ? 130 : 40) * 1024);
  expect(fresh.reduce((n, f) => n + size(f), 0)).toBeLessThan(12_000_000);
  for (const f of files) if (f.includes("/line/") && f.includes("-phone-")) expect(fs.statSync(path.join(__dirname, "../public", f)).size, f).toBeLessThanOrEqual(45 * 1024);
});
