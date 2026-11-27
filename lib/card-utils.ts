import type { Beneficiary } from "@/lib/db";
import type { ParseResult } from "@/lib/parser";
import { checkReadings, referralText, RECHECK_TEXT, type SafetyResult } from "@/lib/safety";
import { t, type Lang, type Key } from "@/lib/i18n";
import type { Card } from "@/lib/visits";

export type FixField = NonNullable<Card["fixField"]>;

export function serviceLabel(card: Card, lang: Lang): string {
  const d = card.draft;
  const s = d.service;
  if (s === "ANC") return d.visitNumber ? t(lang, "svc.ANC", { n: d.visitNumber }) : t(lang, "svc.ANC0");
  if (s === "HBNC") return d.visitDay ? t(lang, "svc.HBNC", { n: d.visitDay }) : "HBNC";
  if (s === "HBYC") return d.childAgeMonths ? t(lang, "svc.HBYC", { n: d.childAgeMonths }) : "HBYC";
  return t(lang, `svc.${s}` as Key);
}

/** The words she said for the service pill (visit number, day, age, vaccine, or the service word). */
export function serviceQuote(card: Card): string | undefined {
  const q = card.draft.sourceQuotes;
  return q.visitNumber ?? q.visitDay ?? q.childAgeMonths ?? q.vaccine ?? q.service;
}

export function safetyOf(card: Card): SafetyResult {
  return checkReadings(card.draft.readings, { newborn: card.draft.service === "HBNC" });
}

export interface ValueChip {
  id: "bp" | "hb" | "weightKg";
  labelKey: Key;
  value: string;
  quote?: string;
  bad: boolean;
}

export function valueChips(card: Card): ValueChip[] {
  const r = card.draft.readings;
  const q = card.draft.sourceQuotes;
  const s = safetyOf(card);
  const out: ValueChip[] = [];
  if (r.bpSys !== undefined || r.bpDia !== undefined) {
    out.push({
      id: "bp", labelKey: "field.bp", value: `${r.bpSys ?? "?"}/${r.bpDia ?? "?"}`, quote: q.bp,
      bad: s.outOfRange.includes("bpSys") || s.outOfRange.includes("bpDia") || r.bpSys === undefined || r.bpDia === undefined,
    });
  }
  if (r.hb !== undefined) out.push({ id: "hb", labelKey: "field.hb", value: String(r.hb), quote: q.hb, bad: s.outOfRange.includes("hb") });
  if (r.weightKg !== undefined) out.push({ id: "weightKg", labelKey: "field.weight", value: `${r.weightKg} kg`, quote: q.weightKg, bad: s.outOfRange.includes("weightKg") });
  return out;
}

export function benName(ben: Beneficiary | undefined, card: Card, lang: Lang): string {
  if (ben) return lang === "mr" && ben.nameDevanagari ? ben.nameDevanagari : ben.name;
  return card.draft.beneficiary.spoken || "?";
}

/** Spoken read-back: numbers first, then who and what, then the question. Referral text is the fixed string only. */
export function readBack(card: Card, ben: Beneficiary | undefined, lang: Lang): string {
  const r = card.draft.readings;
  const parts: string[] = [];
  if (r.bpSys !== undefined && r.bpDia !== undefined) parts.push(`BP ${r.bpSys} by ${r.bpDia}`);
  if (r.hb !== undefined) parts.push(`Hb ${r.hb}`);
  if (r.weightKg !== undefined) parts.push(lang === "mr" ? `वजन ${r.weightKg} किलो` : `wajan ${r.weightKg} kilo`);
  const ml = lang === "mr";
  const who = benName(ben, card, lang);
  const what = serviceLabel(card, lang);
  const lead = parts.length ? parts.join(", ") + ". " : "";
  const s = safetyOf(card);
  if (s.outOfRange.length) return `${lead}${ml ? RECHECK_TEXT.mr : RECHECK_TEXT.hi}`;
  const tail = s.referral ? ` ${referralText(ml ? "mr" : "hi")}` : "";
  return `${lead}${who}, ${what}.${tail} ${ml ? "बरोबर आहे का?" : "Sahi hai?"}`;
}

const NUM = /^\s*(\d+(?:[.,]\d+)?)\s*(?:kg|kilo)?\s*$/i;
const BP_ONLY = /^\s*(\d{2,3})\s*(?:by|\/|-|बाय|upar|ऊपर)\s*(\d{2,3})\s*$/i;

export interface FixOutcome {
  card: Card;
  changed: string[];
  needField: boolean;
}

/**
 * Applies a spoken or typed fix to only the field she names. A bare number needs a chosen chip.
 * The fix text is appended to rawText so every changed quote stays an exact substring of what was said.
 */
export function applyFix(card: Card, text: string, parsed: ParseResult): FixOutcome {
  const draft = structuredClone(card.draft);
  const changed: string[] = [];
  const quotes = draft.sourceQuotes;
  const set = (field: "hb" | "weightKg" | "bpSys" | "bpDia", v: number, quote: string, qkey: string) => {
    draft.readings[field] = v;
    quotes[qkey] = quote;
  };

  let src: { hb?: number; weightKg?: number; bpSys?: number; bpDia?: number; visitNumber?: number; visitDay?: number } = {};
  let q: Record<string, string> = {};
  if (parsed.kind === "confirm" && parsed.correction) {
    const { value, ...rest } = parsed.correction;
    src = rest;
    if (src.hb !== undefined) q.hb = text.match(/(?:hb|एचबी)\s*\d+(?:[.,]\d+)?/i)?.[0] ?? String(src.hb);
    if (src.bpSys !== undefined) q.bp = text.match(/\d{2,3}\s*(?:by|\/|बाय)\s*\d{2,3}/i)?.[0] ?? `${src.bpSys}`;
    if (src.weightKg !== undefined) q.weightKg = text.match(/\d+(?:[.,]\d+)?\s*(?:kg|kilo)/i)?.[0] ?? String(src.weightKg);
    if (value !== undefined && !Object.keys(src).length) {
      src = fromBare(card.fixField, value);
      q = { [card.fixField === "bp" ? "bp" : (card.fixField ?? "")]: text.trim() };
    }
  } else if (parsed.kind === "events" && parsed.events[0]) {
    const e = parsed.events[0];
    src = { ...e.readings, visitNumber: e.visitNumber, visitDay: e.visitDay };
    q = e.sourceQuotes;
  }
  if (!Object.keys(src).length) {
    const bp = BP_ONLY.exec(text);
    const n = NUM.exec(text);
    if (bp && (card.fixField === "bp" || !card.fixField)) {
      src = { bpSys: Number(bp[1]), bpDia: Number(bp[2]) };
      q = { bp: text.trim() };
    } else if (n && card.fixField) {
      src = fromBare(card.fixField, Number(n[1].replace(",", ".")));
      q = { [card.fixField]: text.trim() };
    } else if (n || bp) {
      return { card, changed: [], needField: true };
    }
  }

  if (src.hb !== undefined) { set("hb", src.hb, q.hb ?? String(src.hb), "hb"); changed.push("Hb"); }
  if (src.bpSys !== undefined && src.bpDia !== undefined) {
    set("bpSys", src.bpSys, q.bp ?? "", "bp");
    draft.readings.bpDia = src.bpDia;
    changed.push("BP");
  }
  if (src.weightKg !== undefined) { set("weightKg", src.weightKg, q.weightKg ?? String(src.weightKg), "weightKg"); changed.push("Wajan"); }
  if (src.visitNumber !== undefined && draft.service === "ANC") {
    draft.visitNumber = src.visitNumber;
    quotes.visitNumber = q.visitNumber ?? String(src.visitNumber);
    changed.push("ANC");
  }
  if (src.visitDay !== undefined && draft.service === "HBNC") {
    draft.visitDay = src.visitDay;
    quotes.visitDay = q.visitDay ?? String(src.visitDay);
    changed.push("Din");
  }
  if (!changed.length) return { card, changed: [], needField: false };

  // Recompute flags from the corrected readings.
  const s = checkReadings(draft.readings, { newborn: draft.service === "HBNC" });
  draft.flags = [...draft.flags.filter((f) => f !== "OUT_OF_RANGE" && f !== "REFERRAL"), ...s.flags];
  // Keep only quotes that really are substrings of the combined utterance.
  const raw = `${card.rawText} | ${text.trim()}`;
  for (const k of Object.keys(quotes)) if (!raw.includes(quotes[k])) delete quotes[k];
  return { card: { ...card, draft, rawText: raw, editing: false, fixField: undefined }, changed, needField: false };
}

function fromBare(field: FixField | undefined, v: number) {
  if (field === "hb") return { hb: v };
  if (field === "weightKg") return { weightKg: v };
  if (field === "visitNumber") return { visitNumber: v };
  if (field === "visitDay") return { visitDay: v };
  return {};
}
