// Retakes the app screenshots used by deck/index.html (390x844 @3x, ANM 1024x768 @3x, demo date pinned, fresh data).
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
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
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
await page.screenshot({ path: out("confirm-card.png"), clip: { x: 0, y: 152, width: 390, height: 435 } });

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
await meena.screenshot({ path: out("hbnc-meena.png") });

await tid("nav-claim").click();
await tid("claim-page").waitFor();
await page.waitForTimeout(1500);
await noOverlay();
await page.screenshot({ path: out("paisa2.png") });
await page.addStyleTag({ content: "nav{visibility:hidden!important}" });
await page.evaluate(() => window.scrollTo(0, 0));
{ await page.setViewportSize({ width: 390, height: 1100 }); await page.waitForTimeout(400);
  await tid("unclaimed-no").first().evaluate((e) => { e.style.visibility = "hidden"; });
  const bb = await tid("unclaimed-card").first().boundingBox();
  await page.screenshot({ path: out("unclaimed.png"), clip: { x: bb.x, y: bb.y, width: bb.width, height: 252 } });
  await page.setViewportSize({ width: 390, height: 844 }); }
await page.addStyleTag({ content: "nav{visibility:visible!important}" });
await tid("money-meter").first().screenshot({ path: out("meter.png") }).catch(() => {});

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
await page.waitForTimeout(500);
// ANM view is desktop-first: a second page in the same context (same IndexedDB), 1024x768.
const ap = await ctx.newPage();
await ap.setViewportSize({ width: 1024, height: 768 });
await ap.addInitScript(() => { const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.addEventListener("DOMContentLoaded", () => document.head.appendChild(st)); });
await ap.goto(`${base}/anm?${D}`);
await ap.getByTestId("anm-page").waitFor();
await ap.waitForTimeout(1500);
const aline = ap.locator('[data-testid="anm-line"][data-code="JSY_ANC"]').filter({ hasText: "Rekha Pawar" });
await aline.evaluate((el) => { window.scrollTo(0, 0); });
await ap.waitForTimeout(800);
await ap.screenshot({ path: out("anm.png") });
await ap.screenshot({ path: out("anm-totals.png"), clip: { x: 296, y: 144, width: 704, height: 86 } });
await aline.first().scrollIntoViewIfNeeded();
await aline.first().screenshot({ path: out("anm-line.png") });
const pr = await ctx.newPage();
await pr.setViewportSize({ width: 1024, height: 768 });
await pr.goto(`${base}/print/claim?${D}&o=landscape`);
await pr.waitForTimeout(2000);
await pr.screenshot({ path: out("print-claim.png") });
await browser.close();
console.log("deck shots written");
