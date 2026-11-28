import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";

// Zero serious/critical axe violations on the three ASHA screens at phone size.
for (const path of ["/", "/registers", "/claim"]) {
  test(`axe: ${path} has no serious or critical violations`, async ({ page }) => {
    await page.goto(path);
    await page.waitForSelector('[data-app="ekbaar"]');
    await page.waitForTimeout(1200); // seed + first render
    const res = await new AxeBuilder({ page }).analyze();
    const bad = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}

// ANM dashboard, About and the claim print view at desktop/tablet size.
for (const path of ["/anm", "/about", "/print/claim"]) {
  test(`axe: ${path} has no serious or critical violations (ANM/print/about)`, async ({ page }) => {
    await page.goto(path);
    await page.waitForSelector('[data-app="ekbaar"], [data-testid="about-page"], [data-testid="print-title"]');
    await page.waitForTimeout(1500);
    const res = await new AxeBuilder({ page }).analyze();
    const bad = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
