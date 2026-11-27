// Rules engine: pure functions, no I/O. Money is computed only here.
import type { Beneficiary, ClaimLine, Proof, Settings, VisitEvent } from "../db";
import {
  ANC_VISITS_REQUIRED,
  CATALOG,
  HBNC_DAYS_HOME,
  HBNC_DAYS_INSTITUTIONAL,
  HBYC_GRACE_DAYS,
  HBYC_MONTHS,
  NIKSHAY_WINDOW_DAYS,
  amountFor,
  type Area,
  type ItemCode,
  type Trilingual,
} from "./catalog";
import { addDays, addMonths, ageInMonths, diffDays, monthOf, shortDate } from "./util";

export interface RulesSettings {
  area?: Area;
  ancVisitsRequired?: number;
}
type SettingsLike = Partial<Pick<Settings, "area">> & { ancVisitsRequired?: number };

const cfg = (s?: SettingsLike) => ({
  area: s?.area ?? ("rural" as Area),
  ancRequired: s?.ancVisitsRequired ?? ANC_VISITS_REQUIRED,
});

// ---------- helpers ----------

function sortEvents(events: VisitEvent[]): VisitEvent[] {
  return [...events].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

function groupByBeneficiary(events: VisitEvent[]): Map<string, VisitEvent[]> {
  const out = new Map<string, VisitEvent[]>();
  for (const e of sortEvents(events)) {
    const list = out.get(e.beneficiaryId);
    if (list) list.push(e);
    else out.set(e.beneficiaryId, [e]);
  }
  return out;
}

/** The required HBNC days for this beneficiary (home delivery adds day 1). */
export function hbncRequiredDays(b: Pick<Beneficiary, "deliveryPlace">): readonly number[] {
  return b.deliveryPlace === "home" ? HBNC_DAYS_HOME : HBNC_DAYS_INSTITUTIONAL;
}

/** Map of required HBNC day to the first event that recorded it. */
function hbncDone(b: Beneficiary, evs: VisitEvent[]): Map<number, VisitEvent> {
  const required = hbncRequiredDays(b);
  const done = new Map<number, VisitEvent>();
  for (const e of evs) {
    if (e.service !== "HBNC") continue;
    let day = e.visitDay;
    if (day === undefined && e.visitNumber !== undefined) day = required[e.visitNumber - 1];
    if (day !== undefined && required.includes(day) && !done.has(day)) done.set(day, e);
  }
  return done;
}

/** ANC visits by number (first event wins when duplicated). */
function ancByNumber(evs: VisitEvent[]): Map<number, VisitEvent> {
  const out = new Map<number, VisitEvent>();
  let max = 0;
  for (const e of evs) {
    if (e.service !== "ANC") continue;
    const n = e.visitNumber ?? max + 1;
    if (out.has(n)) continue;
    out.set(n, e);
    max = Math.max(max, n);
  }
  return out;
}

function hbycAge(b: Beneficiary, e: VisitEvent): number | undefined {
  if (e.childAgeMonths !== undefined) return e.childAgeMonths;
  if (b.childDob) {
    const age = ageInMonths(b.childDob, e.date);
    return (HBYC_MONTHS as readonly number[]).includes(age) ? age : undefined;
  }
  return undefined;
}

const isFullImmunisation = (e: VisitEvent) => /full|complete|poore|pura|पूर्ण|पूरे|सब|संपूर्ण/i.test(e.vaccine ?? "");

function makeLine(
  code: ItemCode,
  b: Beneficiary,
  area: Area,
  completing: VisitEvent,
  triggers: VisitEvent[],
  idSuffix = "",
): ClaimLine {
  return {
    id: `${code}:${b.id}${idSuffix}`,
    itemCode: code,
    beneficiaryId: b.id,
    month: monthOf(completing.date),
    amount: amountFor(code, area),
    triggerEventIds: triggers.map((t) => t.id),
    proofRequired: [...CATALOG[code].proofRequired],
    status: "ready",
    updatedAt: completing.createdAt,
  };
}

/** Identity of a line for de-duplication: one per beneficiary and item (HBYC: also per month). */
export function lineKey(line: Pick<ClaimLine, "itemCode" | "beneficiaryId" | "month" | "id">): string {
  if (line.itemCode === "HBYC_VISIT") return `${line.itemCode}|${line.beneficiaryId}|${line.month}`;
  if (line.itemCode === "PPIUCD_ESCORT") {
    const at = line.id.indexOf("@");
    return `${line.itemCode}|${line.beneficiaryId}|${at >= 0 ? line.id.slice(at) : line.month}`;
  }
  return `${line.itemCode}|${line.beneficiaryId}`;
}

// ---------- claim lines ----------

/** Every line earned by the events, in any month. Deterministic. */
function earnedLines(events: VisitEvent[], beneficiaries: Beneficiary[], settings?: SettingsLike): ClaimLine[] {
  const { area, ancRequired } = cfg(settings);
  const byBen = groupByBeneficiary(events);
  const lines: ClaimLine[] = [];
  for (const b of [...beneficiaries].sort((x, y) => x.id.localeCompare(y.id))) {
    const evs = byBen.get(b.id) ?? [];
    if (evs.length === 0) continue;

    // JSY_ANC: once per pregnancy at ANC visit N.
    const anc = ancByNumber(evs);
    const ancDone = [...anc.entries()].filter(([n]) => n >= ancRequired).map(([, e]) => e);
    if (ancDone.length > 0) {
      const completing = sortEvents(ancDone)[0];
      lines.push(makeLine("JSY_ANC", b, area, completing, [completing]));
    }

    // JSY_DELIVERY
    const jd = evs.find((e) => e.service === "JSY_DELIVERY");
    if (jd) lines.push(makeLine("JSY_DELIVERY", b, area, jd, [jd]));

    // HBNC: all required days, no partial payment.
    const required = hbncRequiredDays(b);
    const done = hbncDone(b, evs);
    if (required.every((d) => done.has(d))) {
      const trig = sortEvents(required.map((d) => done.get(d) as VisitEvent));
      lines.push(makeLine("HBNC", b, area, trig[trig.length - 1], trig));
    }

    // HBYC: one line per due month.
    const seenAges = new Set<number>();
    for (const e of evs) {
      if (e.service !== "HBYC") continue;
      const age = hbycAge(b, e);
      if (age === undefined || !(HBYC_MONTHS as readonly number[]).includes(age) || seenAges.has(age)) continue;
      seenAges.add(age);
      lines.push(makeLine("HBYC_VISIT", b, area, e, [e], `:${age}`));
    }

    // Immunisation, once per child per band.
    let full = false;
    let complete = false;
    for (const e of evs) {
      if (e.service !== "IMMUNISATION" || !isFullImmunisation(e)) continue;
      const age = b.childDob ? ageInMonths(b.childDob, e.date) : undefined;
      if (!full && (age === undefined || (age >= 0 && age < 12))) {
        full = true;
        lines.push(makeLine("FULL_IMMUNISATION", b, area, e, [e]));
      } else if (!complete && age !== undefined && age >= 12 && age < 24) {
        complete = true;
        lines.push(makeLine("COMPLETE_IMMUNISATION_1_2", b, area, e, [e]));
      }
    }

    // TB
    const tb = evs.find((e) => e.service === "TB_COMPLETION");
    if (tb) lines.push(makeLine("TB_COMPLETION", b, area, tb, [tb]));
    const seed = evs.find(
      (e) => e.service === "NIKSHAY_SEEDING" && b.tbStartDate !== undefined && diffDays(b.tbStartDate, e.date) <= NIKSHAY_WINDOW_DAYS,
    );
    if (seed) lines.push(makeLine("NIKSHAY_SEEDING", b, area, seed, [seed]));

    // PPIUCD: once per case (one case per event date).
    const casesSeen = new Set<string>();
    for (const e of evs) {
      if (e.service !== "PPIUCD" || casesSeen.has(e.date)) continue;
      casesSeen.add(e.date);
      lines.push(makeLine("PPIUCD_ESCORT", b, area, e, [e], `@${e.date}`));
    }
  }
  return lines;
}

/**
 * Lines earned in `month` (the month of the event that completed the rule).
 * `existing` are lines already stored; anything they already cover is not produced again,
 * so the same events always give the same lines and never a duplicate.
 */
export function deriveClaimLines(
  events: VisitEvent[],
  beneficiaries: Beneficiary[],
  month: string,
  settings?: SettingsLike,
  existing: ClaimLine[] = [],
): ClaimLine[] {
  const have = new Set(existing.map(lineKey));
  const out: ClaimLine[] = [];
  for (const line of earnedLines(events, beneficiaries, settings)) {
    if (line.month !== month) continue;
    const key = lineKey(line);
    if (have.has(key)) continue;
    have.add(key);
    out.push(line);
  }
  return out;
}

/** Stored lines win; derived lines are added only when not already stored. Safe to call repeatedly. */
export function mergeClaimLines(stored: ClaimLine[], derived: ClaimLine[]): ClaimLine[] {
  const seen = new Set<string>();
  const out: ClaimLine[] = [];
  for (const l of [...stored, ...derived]) {
    const key = lineKey(l);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(l);
  }
  return out;
}

// ---------- proof ----------

export type LineState = "in_progress" | "missing_proof" | "ready" | "submitted" | "approved" | "query";

export function proofCount(line: Pick<ClaimLine, "id">, proofs: Pick<Proof, "claimLineId">[]): number {
  return proofs.filter((p) => p.claimLineId === line.id).length;
}

export interface MissingProof {
  line: ClaimLine;
  /** Required proof labels still not attached. */
  missing: string[];
}

export function isMissingProof(line: ClaimLine, proofs: Pick<Proof, "claimLineId">[]): boolean {
  return line.proofRequired.length > 0 && proofCount(line, proofs) < line.proofRequired.length;
}

export function findMissingProof(lines: ClaimLine[], proofs: Pick<Proof, "claimLineId">[]): MissingProof[] {
  const out: MissingProof[] = [];
  for (const line of lines) {
    if (!isMissingProof(line, proofs)) continue;
    out.push({ line, missing: line.proofRequired.slice(proofCount(line, proofs)) });
  }
  return out;
}

/** Display state of a line: missing proof wins over ready, but not over approved or query. */
export function lineState(line: ClaimLine, proofs: Pick<Proof, "claimLineId">[]): LineState {
  if (line.status === "approved" || line.status === "query" || line.status === "submitted") {
    return isMissingProof(line, proofs) && line.status !== "approved" ? "missing_proof" : line.status;
  }
  return isMissingProof(line, proofs) ? "missing_proof" : "ready";
}

// ---------- summary ----------

export interface MonthSummary {
  month: string;
  lineCount: number;
  total: number;
  approved: number;
  pending: number;
  missingProofAmount: number;
  missingProofCount: number;
}

export function monthSummary(lines: ClaimLine[], proofs: Pick<Proof, "claimLineId">[], month: string): MonthSummary {
  const mine = lines.filter((l) => l.month === month);
  const total = mine.reduce((s, l) => s + l.amount, 0);
  const approved = mine.filter((l) => l.status === "approved").reduce((s, l) => s + l.amount, 0);
  const missing = mine.filter((l) => isMissingProof(l, proofs));
  return {
    month,
    lineCount: mine.length,
    total,
    approved,
    pending: total - approved,
    missingProofAmount: missing.reduce((s, l) => s + l.amount, 0),
    missingProofCount: missing.length,
  };
}

// ---------- in progress ----------

export interface InProgress {
  itemCode: "HBNC" | "JSY_ANC";
  beneficiaryId: string;
  done: number;
  required: number;
  /** HBNC days or ANC numbers still to do. */
  remaining: number[];
}

/** Started but not complete. Shown on trackers, never as money. */
export function findInProgress(events: VisitEvent[], beneficiaries: Beneficiary[], settings?: SettingsLike): InProgress[] {
  const { ancRequired } = cfg(settings);
  const byBen = groupByBeneficiary(events);
  const out: InProgress[] = [];
  for (const b of beneficiaries) {
    const evs = byBen.get(b.id) ?? [];
    const required = hbncRequiredDays(b);
    const done = hbncDone(b, evs);
    if (done.size > 0 && done.size < required.length) {
      out.push({ itemCode: "HBNC", beneficiaryId: b.id, done: done.size, required: required.length, remaining: required.filter((d) => !done.has(d)) });
    }
    const anc = ancByNumber(evs);
    const got = [...anc.keys()].filter((n) => n < ancRequired).length;
    if (got > 0 && ![...anc.keys()].some((n) => n >= ancRequired)) {
      const remaining = Array.from({ length: ancRequired }, (_, i) => i + 1).filter((n) => !anc.has(n));
      out.push({ itemCode: "JSY_ANC", beneficiaryId: b.id, done: got, required: ancRequired, remaining });
    }
  }
  return out;
}

// ---------- earned but not claimed ----------

export interface Unclaimed {
  kind: "TB_COMPLETION" | "HBNC_DAY42" | "HBYC_MISSED" | "JSY_DELIVERY";
  itemCode: ItemCode;
  beneficiaryId: string;
  amount: number;
  /** The date the service was due or should have been done. */
  dueDate: string;
  prompt: Trilingual;
  /** Confirming the prompt creates this event (lateEntry true). */
  suggestedEvent: Pick<VisitEvent, "beneficiaryId" | "service" | "date" | "lateEntry"> &
    Partial<Pick<VisitEvent, "visitDay" | "visitNumber" | "childAgeMonths" | "vaccine">>;
}

function name(b: Beneficiary): string {
  return b.name;
}

export function findUnclaimed(
  events: VisitEvent[],
  beneficiaries: Beneficiary[],
  today: string,
  settings?: SettingsLike,
): Unclaimed[] {
  const { area } = cfg(settings);
  const byBen = groupByBeneficiary(events);
  const out: Unclaimed[] = [];
  for (const b of beneficiaries) {
    const evs = byBen.get(b.id) ?? [];

    // TB: expected end date passed, no completion event.
    if (b.tbExpectedEndDate && b.tbExpectedEndDate < today && !evs.some((e) => e.service === "TB_COMPLETION")) {
      const d = b.tbExpectedEndDate;
      out.push({
        kind: "TB_COMPLETION",
        itemCode: "TB_COMPLETION",
        beneficiaryId: b.id,
        amount: amountFor("TB_COMPLETION", area),
        dueDate: d,
        prompt: {
          en: `${name(b)}'s TB course was due to finish on ${shortDate(d)}. Is it complete?`,
          hi: `${name(b)} का टीबी कोर्स ${shortDate(d, "hi")} को पूरा होना था। पूरा हुआ?`,
          mr: `${name(b)} यांचा टीबी कोर्स ${shortDate(d, "mr")} रोजी पूर्ण व्हायचा होता. पूर्ण झाला का?`,
        },
        suggestedEvent: { beneficiaryId: b.id, service: "TB_COMPLETION", date: d, lateEntry: true },
      });
    }

    if (b.deliveryDate) {
      // HBNC: day 42 passed, all earlier visits recorded, day 42 missing.
      const required = hbncRequiredDays(b);
      const done = hbncDone(b, evs);
      const day42 = addDays(b.deliveryDate, 42);
      if (day42 < today && !done.has(42) && required.filter((d) => d !== 42).every((d) => done.has(d))) {
        out.push({
          kind: "HBNC_DAY42",
          itemCode: "HBNC",
          beneficiaryId: b.id,
          amount: amountFor("HBNC", area),
          dueDate: day42,
          prompt: {
            en: `${name(b)}'s baby day 42 visit was due on ${shortDate(day42)}. Was it done?`,
            hi: `${name(b)} के बच्चे का 42वें दिन का दौरा ${shortDate(day42, "hi")} को होना था। हुआ?`,
            mr: `${name(b)} यांच्या बाळाची 42 व्या दिवसाची भेट ${shortDate(day42, "mr")} रोजी होती. झाली का?`,
          },
          suggestedEvent: { beneficiaryId: b.id, service: "HBNC", date: day42, visitDay: 42, visitNumber: required.length, lateEntry: true },
        });
      }

      // JSY_DELIVERY: institutional delivery with no JSY_DELIVERY event.
      if (b.deliveryPlace === "institutional" && !evs.some((e) => e.service === "JSY_DELIVERY")) {
        out.push({
          kind: "JSY_DELIVERY",
          itemCode: "JSY_DELIVERY",
          beneficiaryId: b.id,
          amount: amountFor("JSY_DELIVERY", area),
          dueDate: b.deliveryDate,
          prompt: {
            en: `${name(b)} delivered in hospital on ${shortDate(b.deliveryDate)}. Did you help with the delivery?`,
            hi: `${name(b)} का अस्पताल में प्रसव ${shortDate(b.deliveryDate, "hi")} को हुआ। क्या आपने प्रसव में मदद की?`,
            mr: `${name(b)} यांची रुग्णालयात प्रसूती ${shortDate(b.deliveryDate, "mr")} रोजी झाली. तुम्ही मदत केली का?`,
          },
          suggestedEvent: { beneficiaryId: b.id, service: "JSY_DELIVERY", date: b.deliveryDate, lateEntry: true },
        });
      }
    }

    // HBYC: crossed a due month by more than 7 days with no visit.
    if (b.childDob) {
      const seen = new Set<number>();
      for (const e of evs) if (e.service === "HBYC") {
        const a = hbycAge(b, e);
        if (a !== undefined) seen.add(a);
      }
      for (const m of HBYC_MONTHS) {
        const due = addMonths(b.childDob, m);
        if (diffDays(due, today) > HBYC_GRACE_DAYS && !seen.has(m)) {
          out.push({
            kind: "HBYC_MISSED",
            itemCode: "HBYC_VISIT",
            beneficiaryId: b.id,
            amount: amountFor("HBYC_VISIT", area),
            dueDate: due,
            prompt: {
              en: `${b.childName ?? name(b)}'s ${m}-month visit was due on ${shortDate(due)}. Was it done?`,
              hi: `${b.childName ?? name(b)} का ${m} महीने का दौरा ${shortDate(due, "hi")} को होना था। हुआ?`,
              mr: `${b.childName ?? name(b)} ची ${m} महिन्यांची भेट ${shortDate(due, "mr")} रोजी होती. झाली का?`,
            },
            suggestedEvent: { beneficiaryId: b.id, service: "HBYC", date: due, childAgeMonths: m, lateEntry: true },
          });
        }
      }
    }
  }
  return out;
}

// ---------- next due visits ----------

export interface DueVisit {
  beneficiaryId: string;
  service: "HBNC" | "HBYC" | "ANC";
  /** HBNC day, HBYC age in months, or ANC visit number. */
  number: number;
  /** ANC has no fixed date in the rulebook, so it is undefined for ANC. */
  dueDate?: string;
  overdue: boolean;
  /** Days from today to due date (negative when overdue). */
  daysUntil?: number;
}

/** The next visit still to do for each beneficiary and service. HBNC days, HBYC months 3/6/9/12/15, ANC 1 to 4. */
export function nextDueVisits(
  events: VisitEvent[],
  beneficiaries: Beneficiary[],
  today: string,
  settings?: SettingsLike,
): DueVisit[] {
  const { ancRequired } = cfg(settings);
  const byBen = groupByBeneficiary(events);
  const out: DueVisit[] = [];
  const mk = (b: Beneficiary, service: DueVisit["service"], number: number, dueDate?: string): DueVisit => {
    const daysUntil = dueDate ? diffDays(today, dueDate) : undefined;
    return { beneficiaryId: b.id, service, number, dueDate, overdue: daysUntil !== undefined && daysUntil < 0, daysUntil };
  };
  for (const b of beneficiaries) {
    const evs = byBen.get(b.id) ?? [];
    if (b.deliveryDate) {
      const done = hbncDone(b, evs);
      const next = hbncRequiredDays(b).find((d) => !done.has(d));
      if (next !== undefined) out.push(mk(b, "HBNC", next, addDays(b.deliveryDate, next)));
    }
    if (b.childDob) {
      const seen = new Set<number>();
      for (const e of evs) if (e.service === "HBYC") {
        const a = hbycAge(b, e);
        if (a !== undefined) seen.add(a);
      }
      const next = HBYC_MONTHS.find((m) => !seen.has(m) && diffDays(addMonths(b.childDob as string, m), today) <= HBYC_GRACE_DAYS);
      if (next !== undefined) out.push(mk(b, "HBYC", next, addMonths(b.childDob, next)));
    }
    if (b.category === "pregnant") {
      const anc = ancByNumber(evs);
      const next = Array.from({ length: ancRequired }, (_, i) => i + 1).find((n) => !anc.has(n));
      if (next !== undefined) out.push(mk(b, "ANC", next));
    }
  }
  return out;
}
