// Writes deck/preview/slide-1..5.png (1600x900) from deck/index.html for a quick visual check.
import { chromium } from "playwright";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(pathToFileURL(path.join(root, "deck/index.html")).href);
await p.waitForTimeout(800);
const els = await p.$$("section.slide");
for (let i = 0; i < els.length; i++) await els[i].screenshot({ path: path.join(root, `deck/preview/slide-${i + 1}.png`) });
await b.close();
console.log("previews written");
