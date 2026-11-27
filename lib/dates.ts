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
