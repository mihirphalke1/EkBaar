// Small date helpers for the rules engine. ISO dates only (YYYY-MM-DD), no time zones.

function parts(iso: string): [number, number, number] {
  const [y, m, d] = iso.split("-").map(Number);
  return [y, m, d];
}

function toIso(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function toMs(iso: string): number {
  const [y, m, d] = parts(iso);
  return Date.UTC(y, m - 1, d);
}

export function addDays(iso: string, n: number): string {
  return toIso(toMs(iso) + n * 86_400_000);
}

/** Calendar months, day clamped to the end of a short month (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(iso: string, n: number): string {
  const [y, m, d] = parts(iso);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return toIso(Date.UTC(y, m - 1 + n, Math.min(d, last)));
}

/** b minus a, in whole days. */
export function diffDays(a: string, b: string): number {
  return Math.round((toMs(b) - toMs(a)) / 86_400_000);
}

/** Completed calendar months from dob to date. */
export function ageInMonths(dob: string, date: string): number {
  const [y1, m1, d1] = parts(dob);
  const [y2, m2, d2] = parts(date);
  return (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

const EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const HI = ["जन", "फर", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अग", "सित", "अक्टू", "नव", "दिस"];
const MR = ["जाने", "फेब्रु", "मार्च", "एप्रिल", "मे", "जून", "जुलै", "ऑग", "सप्टें", "ऑक्टो", "नोव्हें", "डिसें"];

/** "20 Nov" style short date for prompts. */
export function shortDate(iso: string, lang: "en" | "hi" | "mr" = "en"): string {
  const [, m, d] = parts(iso);
  const names = lang === "hi" ? HI : lang === "mr" ? MR : EN;
  return `${d} ${names[m - 1]}`;
}
