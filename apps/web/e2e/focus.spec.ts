import { expect, test, type Page } from "@playwright/test";

const START = new Date("2026-03-10T09:00:00");

async function open(page: Page) {
  await page.clock.install({ time: START });
  await page.goto("/");
}

async function useOneMinuteSettings(page: Page) {
  await page.getByLabel("Focus minutes").fill("1");
  await page.getByLabel("Break minutes").fill("1");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
}

test("starts on a fresh Focus session with no tasks and a zero count", async ({ page }) => {
  await open(page);
  await expect(page.getByText("25:00")).toBeVisible();
  await expect(page.getByText("No tasks yet.")).toBeVisible();
  await expect(page.getByLabel("Focus sessions finished today")).toHaveText("0");
});

test("adds, completes and deletes a task", async ({ page }) => {
  await open(page);
  await page.getByLabel("Task title").fill("  Write report  ");
  await page.getByLabel("Task title").press("Enter");
  const box = page.getByRole("checkbox", { name: "Write report" });
  await expect(box).toBeVisible();
  await box.click();
  await expect(box).toBeChecked();
  await page.getByRole("button", { name: "Delete Write report" }).click();
  await expect(page.getByText("No tasks yet.")).toBeVisible();
});

test("rejects an empty or over-long task title", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByText("Enter a task title.")).toBeVisible();
  await page.getByLabel("Task title").fill("a".repeat(81));
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByText("Use 80 characters or fewer.")).toBeVisible();
  await expect(page.getByText("No tasks yet.")).toBeVisible();
});

test("rejects minutes outside 1 to 60 and keeps the old settings", async ({ page }) => {
  await open(page);
  await page.getByLabel("Focus minutes").fill("0");
  await page.getByLabel("Break minutes").fill("abc");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Enter a whole number from 1 to 60.")).toHaveCount(2);
  await expect(page.getByText("25:00")).toBeVisible();
});

test("pauses and resumes the countdown", async ({ page }) => {
  await open(page);
  await useOneMinuteSettings(page);
  await page.getByRole("button", { name: "Start" }).click();
  await page.clock.runFor(20_000);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("00:40")).toBeVisible();
  await page.clock.runFor(30_000);
  await expect(page.getByText("00:40")).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await page.clock.runFor(10_000);
  await expect(page.getByText("00:30")).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByText("01:00")).toBeVisible();
});

test("a finished focus session counts, starts the break, then returns to Focus", async ({ page }) => {
  await open(page);
  await useOneMinuteSettings(page);
  await page.getByRole("button", { name: "Start" }).click();
  await page.clock.runFor(61_000);
  await expect(page.getByText("Focus time is over. Your break has started.")).toBeVisible();
  await expect(page.getByLabel("Focus sessions finished today")).toHaveText("1");
  await expect(page.getByText("Break", { exact: true })).toBeVisible();
  await page.clock.runFor(60_000);
  await expect(page.getByText("Break is over. Press Start for the next focus session.")).toBeVisible();
  await expect(page.getByText("Focus", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Focus sessions finished today")).toHaveText("1");
});

test("tasks, settings and the count survive a reload", async ({ page }) => {
  await open(page);
  await useOneMinuteSettings(page);
  await page.getByLabel("Task title").fill("Keep me");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await page.clock.runFor(61_000);
  await expect(page.getByLabel("Focus sessions finished today")).toHaveText("1");

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Keep me" })).toBeVisible();
  await expect(page.getByLabel("Focus minutes")).toHaveValue("1");
  await expect(page.getByLabel("Focus sessions finished today")).toHaveText("1");
});

test("fits a 360 px wide screen without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  await page.getByLabel("Task title").fill("w".repeat(80));
  await page.getByRole("button", { name: "Add task" }).click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("says so when the browser blocks storage, and still works", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error("blocked");
    };
    Storage.prototype.setItem = () => {
      throw new Error("blocked");
    };
  });
  await open(page);
  await expect(page.getByText("Your data cannot be saved in this browser.")).toBeVisible();
  await page.getByLabel("Task title").fill("Still works");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("checkbox", { name: "Still works" })).toBeVisible();
});

for (const width of [360, 1440]) {
  test(`keeps an 80-character unbroken task title inside the card at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const title = "W".repeat(80);
    await page.getByLabel("Task title").fill(title);
    await page.getByRole("button", { name: "Add task" }).click();

    const text = page.getByText(title, { exact: true });
    const card = page.locator('[data-slot="card"]', { has: text });
    const del = page.getByRole("button", { name: `Delete ${title}` });
    await expect(del).toBeVisible();

    const m = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth);

    const cardBox = (await card.boundingBox())!;
    const textBox = (await text.boundingBox())!;
    const delBox = (await del.boundingBox())!;
    expect(textBox.x).toBeGreaterThanOrEqual(cardBox.x);
    expect(textBox.x + textBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 0.5);
    expect(delBox.x + delBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 0.5);
    expect(textBox.x + textBox.width).toBeLessThanOrEqual(delBox.x + 0.5);

    await del.click({ timeout: 2000 });
    await expect(page.getByText("No tasks yet.")).toBeVisible();
  });
}
