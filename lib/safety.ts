import type { Readings } from "@/lib/db";

/** Range checks. Out of range forces a re-check in the UI. Inclusive bounds. */
export const RANGES = {
  hb: { min: 3, max: 20 },
  bpSys: { min: 60, max: 250 },
  bpDia: { min: 30, max: 150 },
  weightKg: { min: 0.8, max: 6 }, // newborns only
} as const;

export type ReadingField = keyof typeof RANGES;

/** The only text shown when Hb is below 7. No advice, no explanation. */
export const REFERRAL_TEXT = {
  hi: "Hb bahut kam hai. Turant ANM ya PHC ko refer karein.",
  mr: "Hb खूप कमी आहे. लगेच ANM किंवा PHC कडे पाठवा.",
} as const;

/** The same fixed referral, written in Devanagari for the voice only (Indic voices read Latin letters with English sounds). */
export const REFERRAL_SPOKEN = {
  hi: "एचबी बहुत कम है। तुरंत एएनएम या पीएचसी को रेफर करें।",
  mr: "एचबी खूप कमी आहे. लगेच एएनएम किंवा पीएचसी कडे पाठवा.",
  en: "Hb is very low. Refer to the ANM or PHC at once.",
} as const;

export const REFERRAL_HB_BELOW = 7;

export const RECHECK_TEXT = {
  hi: "Yeh value sahi nahi lag rahi. Dobara check karke boliye.",
  mr: "ही किंमत बरोबर वाटत नाही. पुन्हा तपासून सांगा.",
} as const;

export interface SafetyResult {
  outOfRange: ReadingField[];
  referral: boolean;
  flags: ("OUT_OF_RANGE" | "REFERRAL")[];
}

export function checkReadings(r: Readings, opts: { newborn?: boolean } = {}): SafetyResult {
  const outOfRange: ReadingField[] = [];
  const bad = (f: ReadingField, v: number | undefined) => {
    if (v === undefined || Number.isNaN(v)) return;
    if (v < RANGES[f].min || v > RANGES[f].max) outOfRange.push(f);
  };
  bad("hb", r.hb);
  bad("bpSys", r.bpSys);
  bad("bpDia", r.bpDia);
  if (opts.newborn) bad("weightKg", r.weightKg);
  const referral = r.hb !== undefined && !outOfRange.includes("hb") && r.hb < REFERRAL_HB_BELOW;
  const flags: SafetyResult["flags"] = [];
  if (outOfRange.length) flags.push("OUT_OF_RANGE");
  if (referral) flags.push("REFERRAL");
  return { outOfRange, referral, flags };
}

export function referralText(lang: "hi" | "mr"): string {
  return REFERRAL_TEXT[lang];
}

/** Words that must never appear in generated output (non-negotiable 5). */
export const FORBIDDEN_WORDS = ["anaemia", "anemia", "diagnosis", "treatment"] as const;

export function containsForbidden(text: string): boolean {
  const t = text.toLowerCase();
  return FORBIDDEN_WORDS.some((w) => t.includes(w));
}
