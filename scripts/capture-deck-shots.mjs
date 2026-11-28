// Retakes the app screenshots used by deck/index.html (390x844 @2x, demo date pinned, fresh data).
// Usage: node scripts/capture-deck-shots.mjs [baseUrl]   (default http://localhost:3100)
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2] || "http://localhost:3100";
const out = (n) => path.join(root, "deck/img", n);
const GOLDEN = "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.";
const D = "demoToday=2026-11-27";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.addInitScript(() => { const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.addEventListener("DOMContentLoaded", () => document.head.appendChild(st)); });
const tid = (id) => page.getByTestId(id);
const noOverlay = async () => {
  for (const id of ["install-card", "toast"]) if (await tid(id).count()) throw new Error(`${id} visible in shot`);
};

await page.goto(`${base}/?${D}`);
await tid("beneficiary-count").waitFor();
if (await tid("coach-ok").count()) await tid("coach-ok").click();
if (await tid("install-later").count()) await tid("install-later").click();
await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
await page.waitForTimeout(600);
await noOverlay();
await page.screenshot({ path: out("aaj.png") });

await tid("bolo-input").fill(GOLDEN);
await tid("confirm-sheet").waitFor({ timeout: 6000 });
await page.waitForTimeout(900);
await tid("chip-hb").click();
await page.waitForTimeout(400);
await noOverlay();
await page.screenshot({ path: out("confirm.png") });

await tid("confirm-yes").click();
await tid("card-name").filter({ hasText: "Meena Bhoir" }).waitFor();
await page.waitForTimeout(500);
await tid("confirm-yes").click();
await tid("confirm-sheet").waitFor({ state: "hidden" });

await tid("toast").waitFor({ state: "hidden", timeout: 9000 }).catch(() => {});
await tid("nav-registers").click();
await tid("tab-hbnc").click();
const meena = tid("hbnc-row").filter({ hasText: "Meena Bhoir" });
await meena.scrollIntoViewIfNeeded();
await page.waitForTimeout(800);
await page.screenshot({ path: out("hbnc.png") });

await tid("nav-claim").click();
await tid("claim-page").waitFor();
await page.waitForTimeout(1500);
await noOverlay();
await page.screenshot({ path: out("paisa2.png") });

await page.evaluate(() => window.scrollTo(0, 0));
await tid("unclaimed-card").first().getByTestId("unclaimed-yes").click();
const proofPng = Buffer.from(await page.evaluate(() => {
  const c = document.createElement("canvas"); c.width = 240; c.height = 160;
  const g = c.getContext("2d"); g.fillStyle = "#F1F0EA"; g.fillRect(0, 0, 240, 160);
  g.strokeStyle = "#8A90A0"; g.strokeRect(8, 8, 224, 144); g.fillStyle = "#1C2230"; g.font = "20px sans-serif";
  g.fillText("MCP card (demo)", 40, 85); return c.toDataURL("image/png").split(",")[1];
}), "base64");
await page.getByTestId("missing-row").filter({ hasText: "Rekha Pawar" }).getByTestId("proof-input")
  .setInputFiles({ name: "mcp.png", mimeType: "image/png", buffer: proofPng });
await page.waitForTimeout(500);

await tid("role-anm").click();
await tid("anm-page").waitFor();
// ANM view is desktop-first: shoot it at 700 px wide, same aspect as the phone frame.
await page.setViewportSize({ width: 700, height: 1462 });
const line = page.locator('[data-testid="anm-line"][data-code="JSY_ANC"]').filter({ hasText: "Rekha Pawar" });
await line.evaluate((el) => { const y = el.getBoundingClientRect().top + window.scrollY - 24; window.scrollTo(0, y); });
await page.waitForTimeout(1200);
await noOverlay();
await page.screenshot({ path: out("anm-700.png") });

await browser.close();
console.log("deck shots written");
