import { expect, test } from "@playwright/test";

test("home page loads and reaches the API", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "HSC FocusTimer f6m4j5z7" })).toBeVisible();
  await expect(page.getByTestId("api-status")).toHaveText("API: ok");
});
