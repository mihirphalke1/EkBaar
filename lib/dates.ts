/** Seed dates are offsets from demo today, like "T-7" or "T+70". */
export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function resolveOffset(value: string, today: string): string {
  const m = /^T([+-]\d+)?$/.exec(value);
  if (!m) return value; // already an ISO date
  const [y, mo, d] = today.split("-").map(Number);
  const base = new Date(y, mo - 1, d + Number(m[1] ?? 0));
  return isoDate(base);
}

/** Demo today: ?demoToday=YYYY-MM-DD pin, else the real date. */
export function demoToday(pin?: string | null, now: Date = new Date()): string {
  return pin && /^\d{4}-\d{2}-\d{2}$/.test(pin) ? pin : isoDate(now);
}

/**
 * Seed anchor: the day the relative seed dates are resolved against. Seed offsets reach back up to
 * 14 days and must stay inside the current month (Ravi's TB end, Meena's visits), so early in a month
 * the anchor is the 15th. The app then treats that day as "today" (settings.demoToday).
 */
export const SEED_MIN_DAY = 15;
export function seedAnchor(today: string): string {
  const day = Number(today.slice(8, 10));
  return day >= SEED_MIN_DAY ? today : `${today.slice(0, 8)}${String(SEED_MIN_DAY)}`;
}
