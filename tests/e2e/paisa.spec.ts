import path from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const GOLDEN = "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.";
const SHOTS = "docs/screenshots";
const PHOTO = path.join(process.cwd(), "tests/fixtures/mcp-card.png");

async function openClaim(page: Page) {
  await page.goto("/claim");
  await expect(page.getByTestId("claim-page")).toBeVisible();
}

test("Paisa before the demo shows 1,000 / 850 / 150 and Ravi first", async ({ page }) => {
  await openClaim(page);
  await expect(page.getByTestId("stat-total")).toHaveText("₹1,000");
  await expect(page.getByTestId("stat-approved")).toHaveText("₹850");
  await expect(page.getByTestId("stat-pending")).toHaveText("₹150");
  await expect(page.getByTestId("missing-count")).toHaveText("(1)");
  // Approved lines are folded away by default; the toggle brings them back.
  await page.getByTestId("approved-toggle").click();
  await expect(page.getByTestId("claim-line")).toHaveCount(5);
  const first = page.getByTestId("unclaimed-card").first();
  await expect(first).toContainText("Ravi Wagh");
  await expect(first).toContainText("₹1,000");
  await expect(page.getByTestId("unclaimed-card")).toHaveCount(2);
  // The photo input is the real thing an Android phone opens the camera for.
  await expect(page.getByTestId("proof-input").first()).toHaveAttribute("capture", "environment");
  await expect(page.getByTestId("proof-input").first()).toHaveAttribute("accept", "image/*");
  await expect(page.getByTestId("summary-text")).toHaveText("Is mahine 1,000 rupaye bane. 850 approve hue, 150 baaki. 1 praman baaki hain.");
});

test("golden path continues: Ravi TB from unclaimed, proof photo on Rekha, 2,300 / 850 / 1,450", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("beneficiary-count")).toHaveText("40");
  await page.getByTestId("coach-ok").click();
  await page.getByTestId("bolo-input").fill(GOLDEN);
  await expect(page.getByTestId("confirm-sheet")).toBeVisible({ timeout: 5000 });
  await page.getByTestId("confirm-yes").click();
  await expect(page.getByTestId("card-name")).toHaveText("Meena Bhoir");
  await page.getByTestId("confirm-yes").click();
  await expect(page.getByTestId("confirm-sheet")).toBeHidden();
  await expect(page.getByTestId("money-total")).toHaveText("₹1,300");

  await page.getByTestId("nav-claim").click();
  await expect(page.getByTestId("claim-page")).toBeVisible();
  await expect(page.getByTestId("stat-total")).toHaveText("₹1,300");
  await expect(page.getByTestId("missing-count")).toHaveText("(2)");

  // Earned but not claimed: Ravi Wagh TB, first in the list.
  const ravi = page.getByTestId("unclaimed-card").first();
  await expect(ravi).toContainText("Ravi Wagh");
  await ravi.getByTestId("unclaimed-yes").click();
  await expect(page.getByTestId("stat-total")).toHaveText("₹2,300");
  await expect(page.getByTestId("unclaimed-card").filter({ hasText: "Ravi Wagh" })).toHaveCount(0);
  await expect(page.getByTestId("missing-count")).toHaveText("(3)");

  // Proof photo on Rekha's JSY_ANC line.
  const rekha = page.getByTestId("missing-row").filter({ hasText: "Rekha Pawar" });
  await expect(rekha).toContainText("₹300");
  await rekha.getByTestId("proof-input").setInputFiles(PHOTO);
  await expect(page.getByTestId("missing-row").filter({ hasText: "Rekha Pawar" })).toHaveCount(0);
  const rekhaLine = page.locator('[data-testid="claim-line"][data-code="JSY_ANC"]').filter({ hasText: "Rekha Pawar" });
  await expect(rekhaLine.getByTestId("proof-thumb")).toBeVisible();
  await expect(rekhaLine.getByTestId("status-pill")).toHaveAttribute("data-state", "ready");

  await expect(page.getByTestId("stat-total")).toHaveText("₹2,300");
  await expect(page.getByTestId("stat-approved")).toHaveText("₹850");
  await expect(page.getByTestId("stat-pending")).toHaveText("₹1,450");
  await expect(page.getByTestId("missing-count")).toHaveText("(2)");
  await expect(page.getByTestId("money-meter")).toContainText("Praman baaki ₹1,100");
  await expect(page.getByTestId("summary-text")).toHaveText("Is mahine 2,300 rupaye bane. 850 approve hue, 1,450 baaki. 2 praman baaki hain.");

  // Source quote under the line.
  await rekhaLine.getByTestId("why-toggle").click();
  await expect(rekhaLine.getByTestId("why-body")).toContainText("Hb 9.8");

  await expect(page.getByTestId("money-total")).toHaveText("₹2,300");
  await expect(page.getByTestId("toast")).toBeHidden({ timeout: 8000 });
  await page.screenshot({ path: `${SHOTS}/paisa.png`, fullPage: true });

  // Send to ANM: ready lines become "Bheja" and wait in the sync queue (online: acknowledged).
  await page.getByTestId("send-anm").click();
  await expect(page.getByTestId("toast")).toContainText("claim ANM ko bheje");
  await expect(rekhaLine.getByTestId("status-pill")).toHaveAttribute("data-state", "submitted");
  await expect(page.getByTestId("sync-badge")).toContainText("Online");
  await expect(page.getByTestId("stat-total")).toHaveText("₹2,300");
});

test("Abhi nahi hides a prompt and the choice survives reload", async ({ page }) => {
  await openClaim(page);
  await page.getByTestId("unclaimed-card").filter({ hasText: "Meena Bhoir" }).getByTestId("unclaimed-no").click();
  await expect(page.getByTestId("unclaimed-card")).toHaveCount(1);
  await page.reload();
  await expect(page.getByTestId("claim-page")).toBeVisible();
  await expect(page.getByTestId("unclaimed-card")).toHaveCount(1);
});
