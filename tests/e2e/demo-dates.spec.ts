import path from "node:path";
import { expect, test } from "@playwright/test";

// The demo numbers must hold on any date: with a ?demoToday pin, and with no pin on a faked clock.
const GOLDEN = "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.";
const PHOTO = path.join(process.cwd(), "tests/fixtures/mcp-card.png");

const CASES: Array<{ name: string; pin?: string; clock?: string }> = [
  { name: "pin 2026-12-01", pin: "2026-12-01" },
  { name: "pin 2027-01-31", pin: "2027-01-31" },
  { name: "no param, real clock" },
  { name: "no param, clock 2026-12-01", clock: "2026-12-01T09:00:00" },
  { name: "no param, clock 2027-01-31", clock: "2027-01-31T09:00:00" },
];

for (const c of CASES) {
  test(`golden path 1,000 to 2,300 on ${c.name}`, async ({ page }) => {
    if (c.clock) await page.clock.setFixedTime(new Date(c.clock));
    await page.goto(c.pin ? `/?demoToday=${c.pin}` : "/");
    await expect(page.getByTestId("beneficiary-count")).toHaveText("40");
    await page.getByTestId("coach-ok").click();
    await expect(page.getByTestId("money-total")).toHaveText("₹1,000");

    await page.getByTestId("nav-claim").click();
    await expect(page.getByTestId("stat-total")).toHaveText("₹1,000");
    await expect(page.getByTestId("stat-approved")).toHaveText("₹850");
    await expect(page.getByTestId("stat-pending")).toHaveText("₹150");
    await expect(page.getByTestId("unclaimed-card").first()).toContainText("Ravi Wagh");
    await page.getByTestId("nav-today").click();

    await page.getByTestId("bolo-input").fill(GOLDEN);
    await expect(page.getByTestId("confirm-sheet")).toBeVisible({ timeout: 5000 });
    await page.getByTestId("confirm-yes").click();
    await expect(page.getByTestId("card-name")).toHaveText("Meena Bhoir");
    await page.getByTestId("confirm-yes").click();
    await expect(page.getByTestId("confirm-sheet")).toBeHidden();
    await expect(page.getByTestId("money-total")).toHaveText("₹1,300");

    await page.getByTestId("nav-claim").click();
    await page.getByTestId("unclaimed-card").first().getByTestId("unclaimed-yes").click();
    await expect(page.getByTestId("stat-total")).toHaveText("₹2,300");
    await page.getByTestId("missing-row").filter({ hasText: "Rekha Pawar" }).getByTestId("proof-input").setInputFiles(PHOTO);
    await expect(page.getByTestId("stat-approved")).toHaveText("₹850");
    await expect(page.getByTestId("stat-pending")).toHaveText("₹1,450");
  });
}
