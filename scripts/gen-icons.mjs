// Makes the PNG app icons from public/icon.svg. Run: node scripts/gen-icons.mjs
import sharp from "sharp";
import { readFileSync } from "node:fs";

const svg = readFileSync("public/icon.svg");
const TEAL = "#0B5D4B";
const out = (n) => `public/icons/${n}`;
await import("node:fs").then((fs) => fs.mkdirSync("public/icons", { recursive: true }));

for (const s of [192, 512]) await sharp(svg, { density: 384 }).resize(s, s).png().toFile(out(`icon-${s}.png`));
await sharp(svg, { density: 384 }).resize(180, 180).png().toFile(out("apple-touch-icon.png"));
// Maskable: artwork inside the central 80% safe zone on a solid teal square.
const inner = await sharp(svg, { density: 384 }).resize(360, 360).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: TEAL } })
  .composite([{ input: inner, gravity: "center" }]).png().toFile(out("icon-maskable-512.png"));
console.log("icons written");
