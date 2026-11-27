import type { Beneficiary, Readings } from "@/lib/db";

export type ServiceCode =
  | "ANC" | "HBNC" | "HBYC" | "IMMUNISATION" | "FULL_IMMUNISATION" | "JSY_DELIVERY"
  | "TB_SUPPORT" | "TB_COMPLETION" | "NIKSHAY_SEEDING" | "PPIUCD" | "UNKNOWN";

export type EventFlag = "OUT_OF_RANGE" | "REFERRAL" | "LOW_CONFIDENCE" | "LATE_ENTRY";

/** The only fields the parser needs from a beneficiary. Safe to send to the server. */
export type BeneficiaryLite = Pick<Beneficiary, "id" | "name" | "husbandOrParent" | "hamlet" | "category"> & {
  nameDevanagari?: string;
};

export interface BeneficiaryRef {
  match: "exact" | "fuzzy" | "ambiguous" | "unknown";
  id?: string;
  candidates?: string[];
  spoken: string;
}

export interface DraftEvent {
  beneficiary: BeneficiaryRef;
  service: ServiceCode;
  visitNumber?: number;
  visitDay?: number;
  childAgeMonths?: number;
  vaccine?: string;
  readings: Readings;
  date: string; // ISO
  sourceQuotes: Record<string, string>;
  flags: EventFlag[];
}

export interface Warning {
  code: "OUT_OF_RANGE" | "REFERRAL" | "UNKNOWN_NAME" | "AMBIGUOUS_NAME" | "NO_SERVICE";
  eventIndex: number;
  field?: string;
  /** Fixed text only (referral string or a plain re-check request). */
  text?: { hi: string; mr: string };
}

export type Correction = Partial<Readings & { visitNumber: number; visitDay: number }> & { value?: number };

export type Engine = "rules" | "gemini";

export type ParseResult =
  | { kind: "events"; events: DraftEvent[]; warnings: Warning[]; engine: Engine }
  | { kind: "intent"; intent: "DUE_TODAY" | "MONTH_TOTAL" | "BUILD_CLAIM"; engine: "rules" }
  | { kind: "confirm"; value: "yes" | "no"; correction?: Correction; engine: "rules" }
  | { kind: "empty"; engine: "rules" };

export interface ParseOptions {
  /** ISO date used for "aaj", "kal", "parso". Defaults to the real today. */
  today?: string;
}
