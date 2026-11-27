import { parse, type BeneficiaryLite, type ParseResult } from "@/lib/parser";

export interface ExtractOptions {
  today?: string;
  timeoutMs?: number;
  /** Test hook. Defaults to the global fetch. */
  fetchImpl?: typeof fetch;
}

const KINDS = new Set(["events", "intent", "confirm", "empty"]);

/**
 * Client entry point. Asks /api/extract (which may use Gemini when a key is set) and falls back to the
 * local rule parser on any error or after 4 seconds. Works offline: the rule parser needs no network.
 */
export async function extract(text: string, beneficiaries: BeneficiaryLite[], opts: ExtractOptions = {}): Promise<ParseResult> {
  const local = () => parse(text, beneficiaries, { today: opts.today });
  if (!text.trim()) return local();
  const f = opts.fetchImpl ?? (typeof fetch === "function" ? fetch : undefined);
  if (!f) return local();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 4000);
  try {
    const res = await f("/api/extract", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text,
        today: opts.today,
        beneficiaries: beneficiaries.map((b) => ({
          id: b.id, name: b.name, nameDevanagari: b.nameDevanagari,
          husbandOrParent: b.husbandOrParent, hamlet: b.hamlet, category: b.category,
        })),
      }),
      signal: ctl.signal,
    });
    if (!res.ok) return local();
    const data = (await res.json()) as ParseResult;
    if (!data || !KINDS.has(data.kind)) return local();
    return data;
  } catch {
    return local();
  } finally {
    clearTimeout(timer);
  }
}
