import { test, expect } from "@playwright/test";
import { STACKABLE } from "../lib/catalog";
import { OCCASIONS, seededNote } from "../lib/styling";
import { buildStack } from "./helpers";

// AC3: styling note returns tailored copy; with the key removed it still returns elegant seeded copy (FR4, FR5)
test("AC3 styling note is tailored with a key, and seeded (never blank) without one", async ({ page }) => {
  await buildStack(page, ["aurelia", "marisol", "noir-onyx"]);

  // --- Key present (mock provider stub) -> tailored copy
  await page.goto("/settings");
  await page.evaluate(() =>
    localStorage.setItem("byok", JSON.stringify({ provider: "mock", apiKey: "test", model: "mock" })),
  );
  await page.goto("/stack");
  await page.getByLabel("Occasion or vibe").fill("a summer wedding");
  await page.getByRole("button", { name: "Show my styling note" }).click();
  const note = page.getByTestId("styling-note");
  await expect(note).toBeVisible();
  await expect(note).toContainText("a summer wedding");
  await expect(note).toContainText("Aurelia");
  await expect(page.getByTestId("styling-source")).toContainText("Written live");

  // --- Key removed -> a prepared note that says so, never an error or blank
  await page.goto("/settings");
  await page.getByRole("button", { name: "Clear key" }).click();
  expect(await page.evaluate(() => localStorage.getItem("byok"))).toBeNull();
  await page.goto("/stack");
  await expect(page.getByTestId("note-kind")).toContainText("prepared notes");
  await page.getByLabel("Occasion or vibe").fill("a summer wedding");
  await page.getByRole("button", { name: "Show my styling note" }).click();
  await expect(note).toBeVisible();
  const text = (await note.innerText()).trim();
  expect(text.length).toBeGreaterThan(80);
  expect(text.toLowerCase()).not.toContain("error");
  await expect(page.getByTestId("styling-source")).toHaveText("Prepared note");
});

test("edge: a failing live key falls back to seeded copy instead of an error", async ({ page }) => {
  await buildStack(page, ["rose-quartz"]);
  await page.evaluate(() =>
    localStorage.setItem("byok", JSON.stringify({ provider: "mock", apiKey: "fail", model: "mock" })),
  );
  await page.reload();
  await page.getByRole("button", { name: "Use: Evening out" }).click();
  await expect(page.getByLabel("Occasion or vibe")).toHaveValue("an evening out");
  await page.getByRole("button", { name: "Show my styling note" }).click();
  const note = page.getByTestId("styling-note");
  await expect(note).toBeVisible();
  expect((await note.innerText()).trim().length).toBeGreaterThan(80);
  await expect(page.getByTestId("styling-source")).toHaveText("Prepared note");
});

test("settings: provider switch updates key label and models; save and clear localStorage.byok", async ({ page }) => {
  await page.goto("/settings");
  const provider = page.getByLabel("Provider");
  await provider.selectOption("openai");
  await expect(page.getByLabel("OpenAI API key")).toBeVisible();
  await expect(page.getByLabel("Model")).toHaveValue("gpt-4o-mini");
  await provider.selectOption("google");
  await expect(page.getByLabel("Google API key")).toBeVisible();
  await expect(page.getByLabel("Model")).toHaveValue("gemini-2.0-flash");
  await provider.selectOption("anthropic");
  await expect(page.getByLabel("Model")).toHaveValue("claude-haiku-4-5");
  await page.getByLabel("Anthropic API key").fill("sk-ant-test-123");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved in this browser only")).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("byok") || "null"));
  expect(saved).toEqual({ provider: "anthropic", apiKey: "sk-ant-test-123", model: "claude-haiku-4-5" });
  await page.getByRole("button", { name: "Clear key" }).click();
  expect(await page.evaluate(() => localStorage.getItem("byok"))).toBeNull();
});

test("shoppers never read about keys, and the owner's page says what this deployment really does", async ({ page }) => {
  await page.goto("/stack?items=aurelia,marisol");
  await expect(page.getByTestId("note-kind")).toBeVisible();
  await page.getByRole("button", { name: "Show my styling note" }).click();
  await expect(page.getByTestId("styling-source")).toHaveText("Prepared note");
  const words = await page.locator("body").innerText();
  expect(words).not.toMatch(/API key|provider|shared key|AI settings|our stylist/i);
  await expect(page.locator('a[href="/settings"]')).toHaveCount(0);
  await page.goto("/settings");
  await expect(page.getByTestId("writer")).toContainText("On this site the notes are prepared");
  await expect(page.getByRole("main")).not.toContainText("shared key");
});

test("a note names the bracelets in the stack and no others", () => {
  for (const refs of [["marisol"], ["aurelia"], ["marisol", "celeste-lapis"], ["aurelia", "marisol", "noir-onyx"]])
    for (const o of [...OCCASIONS.map((x) => x.value), ""]) {
      const { text } = seededNote(refs, o);
      for (const p of STACKABLE) expect(text.includes(p.name), `${p.name} in the note for ${refs}`).toBe(refs.includes(p.slug));
    }
});

test("empty stack: no note about pieces nobody chose, and an old note goes when its stack does", async ({ page }) => {
  const ask = page.getByRole("button", { name: "Show my styling note" }), note = page.getByTestId("styling-note"), empty = page.getByTestId("note-empty");
  await page.goto("/stack");
  await expect(empty).toContainText("Add a bracelet to your stack first");
  await page.getByLabel("Occasion or vibe").fill("a summer wedding");
  await expect(ask).toBeDisabled();
  await page.getByLabel("Occasion or vibe").press("Enter");
  await page.waitForTimeout(500);
  await expect(note).toHaveCount(0);
  await page.getByRole("button", { name: "Add Marisol to stack" }).click();
  await expect(empty).toHaveCount(0);
  await ask.click();
  await expect(note).toContainText("Marisol");
  await expect(note).not.toContainText("Aurelia");
  // Another stack is another note.
  await page.getByRole("button", { name: "Clear stack" }).click();
  await expect(note).toHaveCount(0);
  await expect(empty).toBeVisible();
  await page.getByRole("button", { name: "Add Celeste Lapis to stack" }).click();
  await expect(note).toHaveCount(0);
  await ask.click();
  await expect(note).toContainText("Celeste Lapis");
  await expect(note).not.toContainText("Marisol");
});
