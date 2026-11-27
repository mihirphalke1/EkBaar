import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const GOLDEN = "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.";
const SHOTS = "docs/screenshots";

async function open(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("beneficiary-count")).toHaveText("40");
}

test("golden path: speak once, confirm two cards, ANC row and HBNC 2 of 6", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("flow-hint")).toContainText("Wispr Flow se boliye: bubble dabaiye aur boliye");
  await expect(page.getByTestId("money-total")).toHaveText("₹1,000");
  await page.screenshot({ path: `${SHOTS}/aaj-first-run.png` });
  await page.getByTestId("coach-ok").click();
  await page.screenshot({ path: `${SHOTS}/aaj.png` });

  // Wispr Flow types like a keyboard: fill the textarea, never press the button. Parse fires after the pause.
  await page.getByTestId("bolo-input").fill(GOLDEN);
  const sheet = page.getByTestId("confirm-sheet");
  await expect(sheet).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId("confirm-count")).toHaveText("1 / 2");
  await expect(page.getByTestId("card-name")).toHaveText("Rekha Pawar");
  await expect(page.getByTestId("service-pill")).toHaveText("ANC 4");
  await expect(page.getByTestId("val-bp")).toHaveText("110/70");
  await expect(page.getByTestId("val-hb")).toHaveText("9.8");
  await expect(page.getByTestId("quote-hb")).toContainText("Hb 9.8");
  await page.getByTestId("chip-hb").click();
  await expect(page.getByTestId("quote-mark")).toHaveText("Hb 9.8");
  await page.screenshot({ path: `${SHOTS}/confirm-sheet.png` });

  await page.getByTestId("confirm-yes").click();
  await expect(page.getByTestId("toast")).toContainText("Save ho gaya");
  await expect(page.getByTestId("card-name")).toHaveText("Meena Bhoir");
  await expect(page.getByTestId("confirm-count")).toHaveText("1 / 1");
  await expect(page.getByTestId("service-pill")).toHaveText("Navjat bhet: din 7");
  await page.getByTestId("confirm-yes").click();
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId("bolo-input")).toHaveValue("");
  await expect(page.getByTestId("money-total")).toHaveText("₹1,300");

  await page.getByTestId("nav-registers").click();
  await expect(page.getByTestId("reg-search")).toBeVisible();
  const row = page.getByTestId("anc-row").filter({ hasText: "Rekha Pawar" });
  await expect(row.getByTestId("anc-slot-4")).toHaveAttribute("data-done", "yes");
  await expect(row.getByTestId("anc-slot-4")).toContainText("Hb 9.8");
  await page.screenshot({ path: `${SHOTS}/registers.png` });

  await page.getByTestId("tab-hbnc").click();
  const meena = page.getByTestId("hbnc-row").filter({ hasText: "Meena Bhoir" });
  await expect(meena.getByTestId("hbnc-tracker-summary")).toContainText("6 mein se 2 hue");
  await expect(meena.locator('li[data-state="done"]')).toHaveCount(2);
  await meena.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/hbnc.png` });
});

test("Hb below 7 shows only the fixed referral text", async ({ page }) => {
  await open(page);
  await page.getByTestId("bolo-input").fill("Aaj Rekha Pawar ka ANC hua, Hb 6.5");
  await page.getByTestId("samjho").click();
  const banner = page.getByTestId("referral-banner");
  await expect(banner).toHaveText("Hb bahut kam hai. Turant ANM ya PHC ko refer karein.");
  await expect(page.getByTestId("confirm-card")).not.toContainText(/anaemia|diagnosis|treatment/i);
});

test("out of range number forces a re-check and the fix changes only that field", async ({ page }) => {
  await open(page);
  await page.getByTestId("bolo-input").fill("Aaj Rekha Pawar ka ANC hua, BP 110 by 70, Hb 25");
  await page.getByTestId("samjho").click();
  await expect(page.getByTestId("range-banner")).toContainText("Dobara boliye");
  await expect(page.getByTestId("confirm-yes")).toBeDisabled();
  await page.getByTestId("confirm-no").click();
  await page.getByTestId("chip-hb").click();
  await page.getByTestId("fix-input").fill("Hb 10.2");
  await page.getByTestId("fix-apply").click();
  await expect(page.getByTestId("val-hb")).toHaveText("10.2");
  await expect(page.getByTestId("val-bp")).toHaveText("110/70");
  await expect(page.getByTestId("confirm-yes")).toBeEnabled();
});

test("ambiguous name asks which woman", async ({ page }) => {
  await open(page);
  await page.getByTestId("bolo-input").fill("Aaj Rekha ka ANC hua, BP 110 by 70");
  await page.getByTestId("samjho").click();
  await expect(page.getByTestId("ambiguous")).toBeVisible();
  await page.getByTestId("pick-b02").click();
  await expect(page.getByTestId("card-name")).toHaveText("Rekha Jadhav");
});

test("draft survives reload; undo brings the card back", async ({ page }) => {
  await open(page);
  await page.getByTestId("bolo-input").fill(GOLDEN);
  await expect(page.getByTestId("confirm-sheet")).toBeVisible({ timeout: 5000 });
  await page.reload();
  await expect(page.getByTestId("bolo-input")).toHaveValue(GOLDEN);
  await expect(page.getByTestId("confirm-count")).toHaveText("1 / 2");
  await page.getByTestId("confirm-yes").click();
  await page.getByTestId("toast-undo").click();
  await expect(page.getByTestId("confirm-count")).toHaveText("1 / 2");
  await expect(page.getByTestId("card-name")).toHaveText("Rekha Pawar");
  await expect(page.getByTestId("money-total")).toHaveText("₹1,000");
});

test("mic without browser support shows the friendly Wispr Flow message", async ({ page }) => {
  await page.addInitScript(() => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  });
  await open(page);
  await page.getByTestId("mic-button").click();
  await expect(page.getByTestId("mic-error")).toContainText("Wispr Flow bubble se boliye ya keyboard se likhiye");
});

test("language toggle switches the Bolo title, due list shows today's newborn visit", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("due-row").first()).toContainText("Meena Bhoir");
  await page.getByTestId("lang-mr").click();
  await expect(page.getByRole("heading", { name: "भेटीबद्दल बोला" })).toBeVisible();
  await expect(page.getByTestId("flow-hint")).toContainText("Wispr Flow वापरा");
  await page.getByTestId("lang-en").click();
  await expect(page.getByRole("heading", { name: "Tell us about the visit" })).toBeVisible();
});

test("gibberish gets a kind message with a Try chip, and the hint clears when typing", async ({ page }) => {
  await open(page);
  await page.getByTestId("bolo-input").fill("kuch bhi random bakwas");
  await expect(page.getByTestId("bolo-note")).toContainText("samajh nahi aaya", { timeout: 4000 });
  await expect(page.getByTestId("try-instead")).toBeVisible();
  await page.getByTestId("bolo-input").fill("kuch bhi random bakwas 2");
  await expect(page.getByTestId("bolo-note")).toHaveCount(0);
});

test("Escape closes the confirm sheet and the draft card stays", async ({ page }) => {
  await open(page);
  await page.getByTestId("try-1").click();
  await expect(page.getByTestId("confirm-sheet")).toBeVisible({ timeout: 6000 });
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("confirm-sheet")).toHaveCount(0);
  await expect(page.getByTestId("pending-cards")).toBeVisible();
});
