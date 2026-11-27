import { expect, test } from "@playwright/test";

test("home shows EkBaar shell and seeded beneficiary count", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-app", "ekbaar");
  await expect(page.getByRole("heading", { name: "EkBaar" })).toBeVisible();
  await expect(page.getByTestId("beneficiary-count")).toHaveText("40");
});
