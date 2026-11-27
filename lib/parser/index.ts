import { isoDate } from "@/lib/dates";
import { checkReadings, REFERRAL_TEXT, RECHECK_TEXT } from "@/lib/safety";
import { detectConfirm, detectIntent } from "./intents";
import {
  buildIndex, findSpans, hamletHints, isStop, matchBeneficiary,
  type NameIndex, type NameSpan,
} from "./names";
import { canon, normalise, quoteRange, quoteToks, tokenize, type Norm, type Tok } from "./normalise";
import { lookupNumberWord } from "./numbers";
import { findVisitFields } from "./ordinals";
import { findReadings } from "./readings";
import { detectService, hasAnyServiceWord, vaccineAt } from "./services";
import type { BeneficiaryLite, DraftEvent, ParseOptions, ParseResult, Warning } from "./types";

export * from "./types";
export { sanitizeEvent, resolveBeneficiary } from "./finalize";

const CONNECT = new Set("aur ani phir nantar fir tab toh to haan han matlab aaj kal parso".split(" ").map(canon));
const DATE_WORD: Record<string, number> = { [canon("aaj")]: 0, [canon("kal")]: -1, [canon("kaal")]: -1, [canon("parso")]: -2, [canon("parsu")]: -2 };

function addDays(today: string, off: number): string {
  const [y, m, d] = today.split("-").map(Number);
  return isoDate(new Date(y, m - 1, d + off));
}

function explicitDay(today: string, day: number): string {
  const [y, m, d] = today.split("-").map(Number);
  const dt = day > d ? new Date(y, m - 2, day) : new Date(y, m - 1, day);
  return isoDate(dt);
}

interface Segment { a: number; b: number; span?: NameSpan; husband?: NameSpan }

function buildSegments(toks: Tok[], spans: NameSpan[]): Segment[] {
  const people = spans.filter((s) => !s.husband);
  if (!people.length) return [{ a: 0, b: toks.length - 1 }];
  const starts: { start: number; span: NameSpan; husband?: NameSpan }[] = [];
  for (const sp of people) {
    const prevHusband = spans.filter((h) => h.husband && h.b < sp.a && sp.a - h.end <= 4).pop();
    let start = prevHusband ? prevHusband.a : sp.a;
    while (start - 1 >= 0 && start - 1 > (starts.length ? starts[starts.length - 1].span.end : -1) && toks[start - 1].type === "word" && CONNECT.has(toks[start - 1].t)) start--;
    starts.push({ start, span: sp, husband: prevHusband });
  }
  const segs: Segment[] = [];
  starts.forEach((s, i) => {
    const a = i === 0 ? 0 : s.start;
    const b = i + 1 < starts.length ? starts[i + 1].start - 1 : toks.length - 1;
    segs.push({ a, b, span: s.span, husband: s.husband });
  });
  return segs;
}

export function parse(text: string, beneficiaries: BeneficiaryLite[], opts: ParseOptions = {}): ParseResult {
  const today = opts.today ?? isoDate(new Date());
  const norm = normalise(text ?? "");
  const toks = tokenize(norm.text);
  if (!toks.length) return { kind: "empty", engine: "rules" };

  const intent = detectIntent(norm.text);
  if (intent) return { kind: "intent", intent, engine: "rules" };
  const confirm = detectConfirm(norm, toks, hasAnyServiceWord(norm.text));
  if (confirm) return confirm;

  const idx = buildIndex(beneficiaries);
  const spans = findSpans(norm, toks, idx);
  const segs = buildSegments(toks, spans);
  const events: DraftEvent[] = [];
  const warnings: Warning[] = [];

  for (const seg of segs) {
    const ev = buildEvent(norm, toks, seg, idx, today);
    if (!ev) continue;
    const i = events.length;
    events.push(ev);
    if (ev.beneficiary.match === "unknown") warnings.push({ code: "UNKNOWN_NAME", eventIndex: i });
    if (ev.beneficiary.match === "ambiguous") warnings.push({ code: "AMBIGUOUS_NAME", eventIndex: i });
    if (ev.service === "UNKNOWN") warnings.push({ code: "NO_SERVICE", eventIndex: i });
    const safe = checkReadings(ev.readings, { newborn: ev.service === "HBNC" || isNewborn(ev, beneficiaries) });
    for (const f of safe.outOfRange) warnings.push({ code: "OUT_OF_RANGE", eventIndex: i, field: f, text: { ...RECHECK_TEXT } });
    if (safe.referral) warnings.push({ code: "REFERRAL", eventIndex: i, field: "hb", text: { ...REFERRAL_TEXT } });
  }
  if (!events.length) return { kind: "empty", engine: "rules" };
  return { kind: "events", events, warnings, engine: "rules" };
}

function isNewborn(ev: DraftEvent, list: BeneficiaryLite[]): boolean {
  const b = list.find((x) => x.id === ev.beneficiary.id);
  return b?.category === "mother_newborn" && ev.readings.weightKg !== undefined;
}

function buildEvent(norm: Norm, toks: Tok[], seg: Segment, idx: NameIndex, today: string): DraftEvent | null {
  const { a, b } = seg;
  const used: boolean[] = toks.map(() => false);
  if (seg.span) for (let k = seg.span.a; k <= seg.span.end; k++) used[k] = true;
  if (seg.husband) for (let k = seg.husband.a; k <= seg.husband.end + 1; k++) used[k] = true;

  const quotes: Record<string, string> = {};
  const readings: DraftEvent["readings"] = {};
  for (const h of findReadings(toks, a, b, used)) {
    if (h.field === "bp") {
      if (h.bpSys !== undefined) readings.bpSys = h.bpSys;
      if (h.bpDia !== undefined) readings.bpDia = h.bpDia;
      quotes.bp = quoteToks(norm, toks, h.a, h.b);
    } else if (h.field === "hb") {
      readings.hb = h.value; quotes.hb = quoteToks(norm, toks, h.a, h.b);
    } else {
      readings.weightKg = h.value; quotes.weightKg = quoteToks(norm, toks, h.a, h.b);
    }
  }

  const vf = findVisitFields(toks, a, b, used);
  const segStart = toks[a].s;
  const segEnd = toks[b].e;
  const segText = norm.text.slice(segStart, segEnd);
  const sh = detectService({ text: segText, hasDay: !!vf.visitDay, hasMonths: !!vf.childAgeMonths });
  let service = sh?.service ?? "UNKNOWN";

  // Date
  let date = today;
  let late = false;
  let dateQuote: string | undefined;
  if (vf.dateDay) {
    date = explicitDay(today, vf.dateDay.value);
    dateQuote = quoteToks(norm, toks, vf.dateDay.a, vf.dateDay.b);
  } else {
    for (let k = a; k <= b; k++) {
      if (toks[k].type === "word" && toks[k].t in DATE_WORD && (!seg.span || k < seg.span.a || k > seg.span.end)) {
        const off = DATE_WORD[toks[k].t];
        date = addDays(today, off);
        dateQuote = quoteToks(norm, toks, k, k);
        break;
      }
    }
  }
  if (date < today) late = true;
  if (dateQuote) quotes.date = dateQuote;

  // Beneficiary
  const spanToks = seg.span ? toks.slice(seg.span.a, seg.span.b + 1).map((t) => t.t) : [];
  let beneficiary: DraftEvent["beneficiary"];
  if (seg.span) {
    const spoken = quoteToks(norm, toks, seg.span.a, seg.span.b);
    const hints = {
      husband: seg.husband ? toks.slice(seg.husband.a, seg.husband.b + 1).map((t) => t.t) : undefined,
      hamlets: hamletHints(idx, toks, a, b),
      service,
    };
    beneficiary = matchBeneficiary(spanToks, spoken, idx, hints);
    quotes.beneficiary = spoken;
  } else {
    beneficiary = { match: "unknown", spoken: "" };
  }
  const bene = beneficiary.id ? idx.list.find((x) => x.id === beneficiary.id) : undefined;

  // Service defaults from the beneficiary's category when text had no keyword
  const flags: DraftEvent["flags"] = [];
  if (service === "UNKNOWN") {
    flags.push("LOW_CONFIDENCE");
    if (bene?.category === "pregnant" && (readings.hb !== undefined || readings.bpSys !== undefined)) service = "ANC";
  } else if (sh && sh.at[1] > sh.at[0]) {
    quotes.service = quoteRange(norm, segStart + sh.at[0], segStart + sh.at[1]);
  }

  const ev: DraftEvent = { beneficiary, service, readings, date, sourceQuotes: quotes, flags };

  if (service === "ANC" && vf.ordinals.length) {
    // choose the ordinal nearest to the service keyword (or the first)
    const svcTok = sh && sh.at[1] > sh.at[0] ? toks.findIndex((t) => t.s >= segStart + sh.at[0]) : -1;
    const o = svcTok >= 0
      ? [...vf.ordinals].sort((x, y) => Math.abs(x.a - svcTok) - Math.abs(y.a - svcTok))[0]
      : vf.ordinals[0];
    ev.visitNumber = o.value;
    // quote the ordinal together with the service word when they sit next to each other
    let qa = o.a;
    let qb = o.b;
    if (svcTok >= 0 && svcTok >= o.b && svcTok - o.b <= 2) qb = svcTok;
    else if (svcTok >= 0 && svcTok < o.a && o.a - svcTok <= 2) qa = svcTok;
    quotes.visitNumber = quoteToks(norm, toks, qa, qb);
  } else if (service === "ANC") {
    // "ANC 4" / "4 ANC": a bare number right next to the keyword
    const svcTok = sh && sh.at[1] > sh.at[0] ? toks.findIndex((t) => t.s >= segStart + sh.at[0]) : -1;
    const near = [svcTok + 1, svcTok - 1].find((k) => k >= a && k <= b && k >= 0 && toks[k]?.type === "num" && !used[k] && /^[1-9]$/.test(toks[k].t));
    if (near !== undefined) {
      ev.visitNumber = Number(toks[near].t);
      quotes.visitNumber = quoteToks(norm, toks, Math.min(near, svcTok), Math.max(near, svcTok));
    }
  }
  if (vf.visitDay && (service === "HBNC" || service === "UNKNOWN")) {
    ev.visitDay = vf.visitDay.value;
    quotes.visitDay = quoteToks(norm, toks, vf.visitDay.a, vf.visitDay.b);
  }
  if (vf.childAgeMonths && (service === "HBYC" || service === "UNKNOWN")) {
    ev.childAgeMonths = vf.childAgeMonths.value;
    quotes.childAgeMonths = quoteToks(norm, toks, vf.childAgeMonths.a, vf.childAgeMonths.b);
    if (![3, 6, 9, 12, 15].includes(ev.childAgeMonths)) flags.push("LOW_CONFIDENCE");
  }
  if (service === "IMMUNISATION") {
    const v = vaccineAt(segText);
    if (v) {
      let name = v.name;
      const vTok = toks.findIndex((t) => t.s >= segStart + v.at[0]);
      let qb = vTok;
      const dose = vf.ordinals.find((o) => Math.abs(o.a - vTok) <= 2);
      if (dose) { name = `${name}-${dose.value}`; qb = Math.max(vTok, dose.b); }
      else {
        const nx = toks[vTok + 1];
        if (nx && nx.type === "num" && /^\d$/.test(nx.t) && !used[vTok + 1]) { name = `${name}-${nx.t}`; qb = vTok + 1; }
      }
      ev.vaccine = name;
      quotes.vaccine = quoteToks(norm, toks, Math.min(vTok, dose ? dose.a : vTok), qb);
    }
  }

  const safe = checkReadings(readings, { newborn: service === "HBNC" || bene?.category === "mother_newborn" });
  for (const f of safe.flags) flags.push(f);
  if (late) flags.push("LATE_ENTRY");
  if (ev.beneficiary.match === "unknown" && !seg.span && service === "UNKNOWN" && !Object.keys(readings).length) return null;
  ev.flags = flags;
  void isStop; void lookupNumberWord;
  return ev;
}
