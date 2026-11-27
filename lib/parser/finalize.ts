import { checkReadings } from "@/lib/safety";
import type { BeneficiaryLite, DraftEvent } from "./types";
import { buildIndex, matchBeneficiary } from "./names";
import { canon } from "./normalise";

/**
 * Drop every field whose source quote is not an exact substring of the utterance
 * (non-negotiable 3), then recompute safety flags in code.
 */
export function sanitizeEvent(ev: DraftEvent, utterance: string): DraftEvent {
  const q = ev.sourceQuotes;
  const ok = (key: string) => typeof q[key] === "string" && q[key].length > 0 && utterance.includes(q[key]);
  const out: DraftEvent = { ...ev, readings: { ...ev.readings }, sourceQuotes: {}, flags: ev.flags.filter((f) => f === "LATE_ENTRY" || f === "LOW_CONFIDENCE") };
  const keep = (key: string) => { if (ok(key)) out.sourceQuotes[key] = q[key]; };
  for (const k of ["beneficiary", "service", "visitNumber", "visitDay", "childAgeMonths", "vaccine", "bp", "hb", "weightKg", "date"]) keep(k);
  if (!ok("visitNumber")) delete out.visitNumber;
  if (!ok("visitDay")) delete out.visitDay;
  if (!ok("childAgeMonths")) delete out.childAgeMonths;
  if (!ok("vaccine")) delete out.vaccine;
  if (!ok("bp")) { delete out.readings.bpSys; delete out.readings.bpDia; }
  if (!ok("hb")) delete out.readings.hb;
  if (!ok("weightKg")) delete out.readings.weightKg;
  if (!ok("service") && out.service !== "UNKNOWN") out.service = "UNKNOWN";
  const safe = checkReadings(out.readings, { newborn: out.service === "HBNC" });
  for (const f of safe.flags) if (!out.flags.includes(f)) out.flags.push(f);
  if (out.service === "UNKNOWN" && !out.flags.includes("LOW_CONFIDENCE")) out.flags.push("LOW_CONFIDENCE");
  return out;
}

/** Name matching used for events that came from the AI path: same code as the rule path. */
export function resolveBeneficiary(spoken: string, list: BeneficiaryLite[], service?: DraftEvent["service"]): DraftEvent["beneficiary"] {
  const toks = canon(spoken).split(/[^a-z]+/).filter(Boolean);
  if (!toks.length) return { match: "unknown", spoken };
  return matchBeneficiary(toks, spoken, buildIndex(list), { service });
}
