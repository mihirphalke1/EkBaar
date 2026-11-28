import path from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const GOLDEN = "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.";
const SHOTS = "docs/screenshots";
const PHOTO = path.join(process.cwd(), "tests/fixtures/mcp-card.png");

function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${page.url()} ${m.text().slice(0, 60)}`); });
  page.on("pageerror", (e) => errors.push(`${page.url()} ${String(e).slice(0, 40)}`));
  return errors;
}

test("full golden path: speak, claim 2,300 / 850 / 1,450, ANM sees the quote and approves, claim prints", async ({ page }) => {
  const errors = watchConsole(page);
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
  await page.getByTestId("unclaimed-card").first().getByTestId("unclaimed-yes").click();
  await expect(page.getByTestId("stat-total")).toHaveText("₹2,300");
  const rekha = page.getByTestId("missing-row").filter({ hasText: "Rekha Pawar" });
  await rekha.getByTestId("proof-input").setInputFiles(PHOTO);
  await expect(page.getByTestId("missing-row").filter({ hasText: "Rekha Pawar" })).toHaveCount(0);
  await expect(page.getByTestId("stat-approved")).toHaveText("₹850");
  await expect(page.getByTestId("stat-pending")).toHaveText("₹1,450");
  await page.getByTestId("send-anm").click();
  await expect(page.getByTestId("toast")).toContainText("claim ANM ko bheje");

  // Role switch: ASHA -> ANM (stored in localStorage).
  await page.getByTestId("role-info").click();
  await expect(page.getByTestId("role-note")).toContainText("isi device");
  await page.getByTestId("role-anm").click();
  await expect(page.getByTestId("anm-page")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("ekbaar.role"))).toBe("anm");
  await expect(page.getByTestId("anm-banner")).toContainText("isi device");
  await expect(page.getByTestId("anm-stat-total")).toHaveText("₹2,300");
  await expect(page.getByTestId("anm-stat-approved")).toHaveText("₹850");

  const line = page.locator('[data-testid="anm-line"][data-code="JSY_ANC"]').filter({ hasText: "Rekha Pawar" });
  await expect(line.getByTestId("source-quote")).toContainText("Hb 9.8");
  await expect(line.getByTestId("anm-proof-thumb")).toBeVisible();
  await line.getByTestId("anm-proof-thumb").click();
  await expect(page.getByTestId("proof-dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  // Remark box is a plain native textarea with the Wispr Flow hint.
  await line.getByTestId("anm-query").click();
  const remark = line.getByTestId("remark-input");
  expect(await remark.evaluate((el) => el.tagName)).toBe("TEXTAREA");
  await expect(line.getByTestId("remark-hint")).toContainText("Wispr Flow se boliye");
  await remark.fill("Photo saaf hai, thik hai");
  await page.screenshot({ path: `${SHOTS}/anm.png`, fullPage: true });
  await line.getByTestId("anm-approve").click();
  await expect(line).toHaveAttribute("data-status", "approved");
  await expect(page.getByTestId("anm-stat-approved")).toHaveText("₹1,150");

  // Late-entry and missing-proof filters.
  await page.getByTestId("filter-late").click();
  await expect(page.getByTestId("anm-line").filter({ hasText: "Ravi Wagh" })).toHaveCount(1);
  await page.getByTestId("filter-missing").click();
  await expect(page.getByTestId("anm-line").first()).toContainText("Praman baaki");
  await page.getByTestId("filter-all").click();

  // The ASHA sees the ANM decision.
  await page.getByTestId("role-asha").click();
  await page.getByTestId("nav-claim").click();
  await page.getByTestId("approved-toggle").click();
  await expect(page.locator('[data-testid="claim-line"][data-code="JSY_ANC"]').filter({ hasText: "Rekha Pawar" }).getByTestId("status-pill")).toHaveAttribute("data-state", "approved");
  await expect(page.getByTestId("stat-approved")).toHaveText("₹1,150");

  // Print the claim.
  await page.goto("/print/claim");
  await expect(page.getByTestId("print-title")).toHaveText("ASHA monthly incentive claim");
  await expect(page.getByTestId("print-meta")).toContainText("Jambhulpada SC (demo)");
  await expect(page.getByTestId("print-meta")).toContainText("Sunita Patil");
  await expect(page.getByTestId("print-grand")).toHaveText("₹2,300");
  await expect(page.getByTestId("print-words")).toContainText("Two Thousand Three Hundred rupees only");
  await expect(page.getByTestId("print-row").first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/print-claim.png`, fullPage: true });
  expect(errors).toEqual([]);
});

test("ANM can return a line with a remark and the ASHA sees it", async ({ page }) => {
  await page.goto("/anm");
  const line = page.getByTestId("anm-line").filter({ hasText: "Siddhi Valvi" }).first();
  await expect(line).toBeVisible();
  await line.getByTestId("anm-query").click();
  await line.getByTestId("remark-input").fill("MCP card ki photo dobara lijiye");
  await line.getByTestId("anm-query-send").click();
  await expect(line).toHaveAttribute("data-status", "query");
  await page.goto("/claim");
  await expect(page.getByTestId("anm-remark").first()).toContainText("MCP card ki photo dobara lijiye");
});

const VIEWS: [string, string][] = [
  ["anc", "ANC register"],
  ["hbnc", "HBNC recording format"],
  ["hbyc", "HBYC card"],
  ["immunisation", "Immunisation due list"],
  ["claim", "ASHA monthly incentive claim"],
];

for (const [view, title] of VIEWS) {
  test(`print view /print/${view} renders title, header grid and rows in both orientations`, async ({ page }) => {
    const errors = watchConsole(page);
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.goto(`/print/${view}`);
    await expect(page.getByTestId("print-title").first()).toHaveText(title);
    await expect(page.getByTestId("print-meta").first()).toContainText("Sunita Patil");
    await expect(page.getByTestId("print-meta").first()).toContainText("Wada");
    await expect(page.getByTestId("print-row").first()).toBeVisible();
    await expect(page.getByTestId("print-button")).toBeVisible();
    await expect(page.getByTestId("print-signatures").first()).toContainText("Signature of ASHA");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/aadhaar|bank account|phone no|not an official government format|synthetic demo data/i);
    if (view === "claim") await expect(page.getByTestId("print-grand")).toBeVisible();
    for (const o of ["portrait", "landscape"] as const) {
      await page.getByTestId(`orient-${o}`).click();
      await expect(page).toHaveURL(new RegExp(`o=${o}`));
      const paper = page.getByTestId("print-paper");
      await expect(paper).toHaveAttribute("data-orientation", o);
      const w = await paper.evaluate((el) => ({ box: el.getBoundingClientRect().width, scroll: el.scrollWidth, wrap: (el.parentElement as HTMLElement).scrollWidth, wrapW: (el.parentElement as HTMLElement).clientWidth }));
      expect(Math.round(w.box)).toBeGreaterThan(o === "landscape" ? 1100 : 780);
      expect(w.scroll).toBeLessThanOrEqual(Math.ceil(w.box));
      const over = await paper.evaluate((el) => {
        const right = el.getBoundingClientRect().right;
        return [...el.querySelectorAll("th,td,table")].filter((n) => n.getBoundingClientRect().right > right + 1).length;
      });
      expect(over).toBe(0);
    }
    await page.reload();
    await expect(page.getByTestId("print-paper")).toHaveAttribute("data-orientation", "landscape");
    expect(errors).toEqual([]);
  });
}

test("/about explains the story and has the references", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/about");
  await expect(page.getByTestId("about-page")).toBeVisible();
  await expect(page.getByTestId("about-step")).toHaveCount(4);
  await expect(page.getByText("The entry of a single name has to be done in five registers.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Wispr Flow Android/ })).toHaveAttribute("href", "https://wisprflow.ai/android");
  expect(errors).toEqual([]);
});
