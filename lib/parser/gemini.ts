/**
 * Server-side AI path. The model only reads words out of the utterance; every field it returns
 * needs a source quote that is an exact substring of the utterance or it is dropped. Names are
 * matched, ranges checked and money handled by our own code, never by the model.
 */
import { z } from "zod";
import { isoDate } from "@/lib/dates";
import { resolveBeneficiary, sanitizeEvent } from "./finalize";
import type { BeneficiaryLite, DraftEvent, ParseResult, ServiceCode } from "./types";

export const SERVICES: ServiceCode[] = [
  "ANC", "HBNC", "HBYC", "IMMUNISATION", "FULL_IMMUNISATION", "JSY_DELIVERY",
  "TB_SUPPORT", "TB_COMPLETION", "NIKSHAY_SEEDING", "PPIUCD", "UNKNOWN",
];

const num = z.number().finite().optional();
export const AiEventSchema = z.object({
  spoken_name: z.string().optional(),
  service: z.enum(SERVICES as [ServiceCode, ...ServiceCode[]]).optional(),
  visitNumber: num,
  visitDay: num,
  childAgeMonths: num,
  vaccine: z.string().optional(),
  bpSys: num,
  bpDia: num,
  hb: num,
  weightKg: num,
  date_offset_days: z.number().int().min(-7).max(0).optional(),
  source_quotes: z.record(z.string(), z.string()).default({}),
});
export const AiResponseSchema = z.object({ events: z.array(AiEventSchema).max(10) });
export type AiResponse = z.infer<typeof AiResponseSchema>;

export const RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    events: {
      type: "array",
      items: {
        type: "object",
        properties: {
          spoken_name: { type: "string" },
          service: { type: "string", enum: SERVICES },
          visitNumber: { type: "integer" },
          visitDay: { type: "integer" },
          childAgeMonths: { type: "integer" },
          vaccine: { type: "string" },
          bpSys: { type: "number" },
          bpDia: { type: "number" },
          hb: { type: "number" },
          weightKg: { type: "number" },
          date_offset_days: { type: "integer" },
          source_quotes: {
            type: "object",
            properties: Object.fromEntries(
              ["beneficiary", "service", "visitNumber", "visitDay", "childAgeMonths", "vaccine", "bp", "hb", "weightKg", "date"].map((k) => [k, { type: "string" }]),
            ),
          },
        },
        required: ["source_quotes"],
      },
    },
  },
  required: ["events"],
} as const;

export const SYSTEM_PROMPT = [
  "You read one spoken visit note from an ASHA worker (Hindi, Marathi or Hinglish) and return JSON.",
  "Extract only what was said. Never infer a reading that was not spoken. Never compute money, eligibility or medical meaning. Never give advice.",
  "Use the service enum exactly. Keep the beneficiary name as spoken in spoken_name.",
  "Every field you return needs an entry in source_quotes with the exact characters copied from the utterance (same spelling, same case). Keys: beneficiary, service, visitNumber, visitDay, childAgeMonths, vaccine, bp (for bpSys and bpDia together), hb, weightKg, date.",
  "Numbers spoken as words become digits (nau point aath = 9.8). BP is systolic over diastolic.",
  "date_offset_days: 0 for aaj/today, -1 for kal/yesterday, -2 for parso. Omit if no date word was said.",
  "One object per beneficiary visit in the order spoken. If nothing can be extracted return {\"events\":[]}.",
].join("\n");

export function buildPrompt(text: string, list: BeneficiaryLite[]): string {
  // Names, husband names and hamlets of synthetic demo data only. No IDs, no card numbers.
  const people = list.map((b) => ({ name: b.name, husbandOrParent: b.husbandOrParent, hamlet: b.hamlet }));
  return `Known names (for spelling only):\n${JSON.stringify(people)}\n\nUtterance:\n${text}`;
}

function addDays(today: string, off: number): string {
  const [y, m, d] = today.split("-").map(Number);
  return isoDate(new Date(y, m - 1, d + off));
}

/** Turn validated AI output into draft events. Fields without a valid quote are dropped. */
export function aiToDrafts(ai: AiResponse, text: string, list: BeneficiaryLite[], today: string): DraftEvent[] {
  return ai.events.map((e) => {
    const q = e.source_quotes;
    const draft: DraftEvent = {
      beneficiary: { match: "unknown", spoken: "" },
      service: e.service ?? "UNKNOWN",
      readings: {},
      date: today,
      sourceQuotes: {},
      flags: [],
    };
    const take = (key: string, quote = q[key]) => { if (quote && text.includes(quote)) draft.sourceQuotes[key] = quote; };
    take("service");
    take("beneficiary", q.beneficiary ?? (e.spoken_name && text.includes(e.spoken_name) ? e.spoken_name : undefined));
    const spoken = draft.sourceQuotes.beneficiary;
    if (spoken) draft.beneficiary = resolveBeneficiary(spoken, list, draft.service);
    if (e.visitNumber !== undefined) { draft.visitNumber = e.visitNumber; take("visitNumber"); }
    if (e.visitDay !== undefined) { draft.visitDay = e.visitDay; take("visitDay"); }
    if (e.childAgeMonths !== undefined) { draft.childAgeMonths = e.childAgeMonths; take("childAgeMonths"); }
    if (e.vaccine !== undefined) { draft.vaccine = e.vaccine; take("vaccine"); }
    if (e.bpSys !== undefined) draft.readings.bpSys = e.bpSys;
    if (e.bpDia !== undefined) draft.readings.bpDia = e.bpDia;
    if (e.bpSys !== undefined || e.bpDia !== undefined) take("bp");
    if (e.hb !== undefined) { draft.readings.hb = e.hb; take("hb"); }
    if (e.weightKg !== undefined) { draft.readings.weightKg = e.weightKg; take("weightKg"); }
    if (e.date_offset_days !== undefined && q.date && text.includes(q.date)) {
      draft.date = addDays(today, e.date_offset_days);
      draft.sourceQuotes.date = q.date;
      if (e.date_offset_days < 0) draft.flags.push("LATE_ENTRY");
    }
    return sanitizeEvent(draft, text);
  });
}

const FIELDS = ["visitNumber", "visitDay", "childAgeMonths", "vaccine"] as const;

/** Rules output is the base. The AI only fills what the rules missed, or adds events the rules did not find. */
export function mergeAi(rules: ParseResult, aiEvents: DraftEvent[], text: string): ParseResult {
  if (rules.kind !== "events") {
    return aiEvents.length ? { kind: "events", events: aiEvents, warnings: [], engine: "gemini" } : rules;
  }
  const events = rules.events.map((r) => ({ ...r, readings: { ...r.readings }, sourceQuotes: { ...r.sourceQuotes }, flags: [...r.flags] }));
  const taken = new Set<number>();
  events.forEach((r, i) => {
    let j = aiEvents.findIndex((a, k) => !taken.has(k) && r.beneficiary.id && a.beneficiary.id === r.beneficiary.id);
    if (j < 0 && aiEvents.length === events.length && !taken.has(i)) j = i;
    if (j < 0) return;
    taken.add(j);
    const a = aiEvents[j];
    if (r.service === "UNKNOWN" && a.service !== "UNKNOWN" && a.sourceQuotes.service) {
      r.service = a.service; r.sourceQuotes.service = a.sourceQuotes.service;
      r.flags = r.flags.filter((f) => f !== "LOW_CONFIDENCE");
    }
    for (const f of FIELDS) {
      if (r[f] === undefined && a[f] !== undefined && a.sourceQuotes[f]) {
        (r as unknown as Record<string, unknown>)[f] = a[f];
        r.sourceQuotes[f] = a.sourceQuotes[f];
      }
    }
    for (const [k, quote] of [["hb", "hb"], ["weightKg", "weightKg"]] as const) {
      if (r.readings[k] === undefined && a.readings[k] !== undefined && a.sourceQuotes[quote]) {
        r.readings[k] = a.readings[k]; r.sourceQuotes[quote] = a.sourceQuotes[quote];
      }
    }
    if (r.readings.bpSys === undefined && r.readings.bpDia === undefined && a.sourceQuotes.bp) {
      if (a.readings.bpSys !== undefined) r.readings.bpSys = a.readings.bpSys;
      if (a.readings.bpDia !== undefined) r.readings.bpDia = a.readings.bpDia;
      r.sourceQuotes.bp = a.sourceQuotes.bp;
    }
    if (r.beneficiary.match === "unknown" && a.beneficiary.match !== "unknown") r.beneficiary = a.beneficiary;
  });
  aiEvents.forEach((a, k) => {
    if (!taken.has(k) && a.beneficiary.match !== "unknown" && !events.some((r) => r.beneficiary.id && r.beneficiary.id === a.beneficiary.id)) events.push(a);
  });
  return { ...rules, events: events.map((e) => sanitizeEvent(e, text)), engine: "gemini" };
}

export interface GeminiOptions {
  apiKey: string;
  model: string;
  timeoutMs?: number;
}

/** Calls Gemini. Throws on any problem; the caller then returns the rules result. */
export async function callGemini(text: string, list: BeneficiaryLite[], opts: GeminiOptions): Promise<AiResponse> {
  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey: opts.apiKey });
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 4000);
  try {
    const res = await ai.models.generateContent({
      model: opts.model,
      contents: buildPrompt(text, list),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: RESPONSE_JSON_SCHEMA,
        temperature: 0,
        abortSignal: ctl.signal,
      },
    });
    return AiResponseSchema.parse(JSON.parse(res.text ?? ""));
  } finally {
    clearTimeout(timer);
  }
}
