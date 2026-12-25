import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "phone", width: 390, height: 844 },
];

test("the page has exactly one h1 and the name still links home at every viewport", async ({ page }) => {
  for (const { width, height } of VIEWPORTS) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText("Focus Timer");
    const link = page.getByRole("link", { name: "Focus Timer" });
    await expect(link).toHaveAttribute("href", "/");
  }
});
