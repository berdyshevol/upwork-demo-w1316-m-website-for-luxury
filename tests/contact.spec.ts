import { test, expect, type Page } from "@playwright/test";
import { TOPICS } from "../lib/contact";
import { POLICY } from "../lib/site";

const topic = (page: Page, name: string) => page.getByRole("radio", { name });
const message = (page: Page) => page.getByLabel("Your message");
const see = (page: Page) => page.getByRole("button", { name: "See the letter" });
const open = async (page: Page, address = "/contact") => { await page.goto(address); await page.waitForLoadState("networkidle"); };

test("the letter is shown as the owner would get it: nothing leaves the page, and Edit brings all of it back", async ({ page }) => {
  await open(page);
  await expect(page.getByText("nothing is sent or kept")).toBeVisible();
  await topic(page, "Several of one piece").check({ force: true });
  await page.getByLabel("Which piece").selectOption("marisol");
  await page.getByLabel("How many").fill("6");
  await page.getByLabel("Needed by").fill("2027-05-01");
  await message(page).fill("Six of these.\nCould the gold be silver?");
  await page.getByLabel(/^Your name/).fill("Ana");
  await page.getByLabel(/^Reply email/).fill("ana@example.com");
  const asked: string[] = [], address = page.url(), cookies = await page.context().cookies();
  page.on("request", (r) => asked.push(r.url()));
  await see(page).click();
  const letter = page.getByTestId("letter");
  for (const words of ["Several of one piece", "Marisol", "How many: 6", "2027-05-01", "Could the gold be silver?", "Ana", "ana@example.com"]) await expect(letter).toContainText(words);
  await expect(page.getByTestId("not-sent")).toHaveText("Nothing was sent. In the live shop this would reach the owner.");
  await expect(page.getByTestId("not-sent")).toBeFocused();
  await page.waitForTimeout(400);
  expect(asked.filter((u) => !u.includes("/renders/"))).toEqual([]);
  expect(page.url()).toBe(address);
  expect(await page.context().cookies()).toEqual(cookies);
  await page.getByRole("button", { name: "Edit" }).click();
  await expect(message(page)).toHaveValue("Six of these.\nCould the gold be silver?");
  await expect(message(page)).toBeFocused();
  await expect(topic(page, "Several of one piece")).toBeChecked();
  await expect(page.getByLabel("Which piece")).toHaveValue("marisol");
  await expect(page.getByLabel("How many")).toHaveValue("6");
  await expect(page.getByLabel("Needed by")).toHaveValue("2027-05-01");
  await expect(page.getByLabel(/^Your name/)).toHaveValue("Ana");
  await expect(page.getByLabel(/^Reply email/)).toHaveValue("ana@example.com");
});

test("a slip in the email is said beside it, and nothing typed is lost", async ({ page }) => {
  await open(page);
  await see(page).click();
  await expect(page.getByText("Write a few words first.")).toBeVisible();
  await expect(message(page)).toBeFocused();
  await message(page).fill("Hello");
  await page.getByLabel(/^Reply email/).fill("ana@post");
  await page.getByLabel(/^Reply email/).press("Enter");
  await expect(page.locator("#email-wrong")).toContainText("looks incomplete");
  await expect(page.getByLabel(/^Reply email/)).toBeFocused();
  await expect(page.getByLabel(/^Reply email/)).toHaveAttribute("aria-invalid", "true");
  await expect(message(page)).toHaveValue("Hello");
  await page.getByLabel(/^Reply email/).fill("");
  await see(page).click();
  await expect(page.getByTestId("letter")).toContainText("No reply address.");
});

test("answers are the shop's own terms and size table", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("answer")).toHaveCount(0);
  for (const t of TOPICS) {
    await topic(page, t.label).check({ force: true });
    await expect(page.getByTestId("answer")).toContainText(t.answer);
    await expect(page.getByTestId("answer").getByRole("link")).toHaveAttribute("href", t.href);
  }
  await topic(page, "An order").check({ force: true });
  await expect(page.getByTestId("answer")).toContainText(POLICY.dispatch);
  await expect(page.getByTestId("answer")).toContainText(`within ${POLICY.returnDays} days`);
  await topic(page, "A size").check({ force: true });
  await expect(page.getByTestId("answer")).toContainText("from 5 to 7 in");
});

test("a question about a size brings the piece along, and bad addresses are ignored", async ({ page, baseURL }) => {
  await open(page, "/product/aurelia");
  await page.getByRole("link", { name: "How to measure" }).click();
  await page.getByRole("link", { name: "Ask us about your size" }).click();
  await expect(page).toHaveURL(/\/contact\?about=size&piece=aurelia$/);
  await expect(topic(page, "A size")).toBeChecked();
  await expect(page.getByTestId("letter-piece")).toContainText("Aurelia");
  await page.getByRole("button", { name: "Remove Aurelia from the letter" }).click();
  await expect(page.getByTestId("letter-piece")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Add my wrist/ })).toHaveCount(0);
  await page.context().addCookies([{ name: "eleve-wrist", value: "53", url: baseURL! }]);
  await open(page, "/contact?about=size&piece=aurelia");
  await message(page).fill("Hello.");
  await page.getByRole("button", { name: "Add my wrist, 6 5/8 in" }).click();
  await expect(message(page)).toHaveValue("Hello. My wrist is 6⅝ in.");
  for (const bad of ["?about=nothing&piece=ghost", "?about=size&about=gift&piece=%00", "?piece=aurelia~petite"]) {
    const res = await page.goto(`/contact${bad}`);
    expect(res!.status(), bad).toBe(200);
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await expect(page.getByTestId("letter-piece")).toHaveCount(0);
  }
});

test("by keyboard alone, and without JavaScript nothing can be sent", async ({ page, browser, baseURL }) => {
  await open(page);
  await topic(page, "A size").focus();
  await page.keyboard.press("ArrowRight");
  await expect(topic(page, "A gift")).toBeChecked();
  expect(await topic(page, "A gift").evaluate((el) => getComputedStyle(el.closest("label")!).outlineStyle)).toBe("solid");
  await message(page).focus();
  await page.keyboard.type("Hello");
  await see(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("not-sent")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Edit" })).toBeFocused();

  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL }), bare = await ctx.newPage();
  await bare.goto("/contact?about=size");
  await expect(bare.getByRole("button", { name: "See the letter" })).toBeHidden();
  await expect(bare.locator("noscript p")).toBeVisible();
  await message(bare).fill("Secret");
  await bare.getByLabel(/^Reply email/).fill("a@b.co");
  await bare.getByLabel(/^Reply email/).press("Enter");
  expect(bare.url()).toMatch(/\/contact\?about=size$/);
  await ctx.close();
});
