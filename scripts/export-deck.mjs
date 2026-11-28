import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(pathToFileURL(path.join(root, "deck/index.html")).href, { waitUntil: "load" });
await page.pdf({
  path: path.join(root, "deck/EkBaar_Deck.pdf"),
  width: "1600px",
  height: "900px",
  printBackground: true,
  preferCSSPageSize: true,
});
await browser.close();
console.log("Wrote deck/EkBaar_Deck.pdf");
