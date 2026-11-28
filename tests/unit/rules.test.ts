import { describe, expect, it } from "vitest";
import type { Beneficiary, ClaimLine, Proof, VisitEvent } from "@/lib/db";
import {
  CATALOG,
  CATALOG_LIST,
  amountFor,
  deriveClaimLines,
  findInProgress,
  findMissingProof,
  findUnclaimed,
  mergeClaimLines,
  monthSummary,
  nextDueVisits,
  addDays,
  addMonths,
} from "@/lib/rules";

const TODAY = "2026-11-27";
const MONTH = "2026-11";
let n = 0;
const ev = (beneficiaryId: string, service: VisitEvent["service"], date: string, x: Partial<VisitEvent> = {}): VisitEvent => ({
  id: `t${++n}`,
  beneficiaryId,
  service,
  date,
  readings: {},
  rawText: "",
  sourceQuotes: {},
  engine: "rules",
  lateEntry: false,
  createdAt: n,
  ...x,
});
const ben = (id: string, x: Partial<Beneficiary> = {}): Beneficiary => ({
  id,
  name: `Name ${id}`,
  nameDevanagari: id,
  husbandOrParent: "n/a",
  hamlet: "H",
  category: "pregnant",
  area: "rural",
  ...x,
});
const codes = (lines: ClaimLine[]) => lines.map((l) => l.itemCode);

describe("catalog", () => {
  it("has every RULEBOOK amount", () => {
    expect(amountFor("JSY_ANC", "rural")).toBe(300);
    expect(amountFor("JSY_ANC", "urban")).toBe(200);
    expect(amountFor("JSY_DELIVERY", "rural")).toBe(300);
    expect(amountFor("JSY_DELIVERY", "urban")).toBe(200);
    expect(amountFor("HBNC")).toBe(250);
    expect(amountFor("HBYC_VISIT")).toBe(50);
    expect(amountFor("FULL_IMMUNISATION")).toBe(100);
    expect(amountFor("COMPLETE_IMMUNISATION_1_2")).toBe(75);
    expect(amountFor("TB_COMPLETION")).toBe(1000);
    expect(amountFor("NIKSHAY_SEEDING")).toBe(50);
    expect(amountFor("PPIUCD_ESCORT")).toBe(300);
  });
  it("has 9 items with three labels and integer amounts", () => {
    expect(CATALOG_LIST).toHaveLength(9);
    for (const i of CATALOG_LIST) {
      expect(i.label.en && i.label.hi && i.label.mr).toBeTruthy();
      expect(Number.isInteger(i.amount.rural) && Number.isInteger(i.amount.urban)).toBe(true);
      expect(CATALOG[i.code]).toBe(i);
    }
  });
});

describe("JSY_ANC", () => {
  const b = ben("a");
  const three = [1, 2, 3].map((k) => ev("a", "ANC", `2026-10-${10 + k}`, { visitNumber: k }));
  it("no line before ANC 4", () => {
    expect(deriveClaimLines(three, [b], "2026-10")).toEqual([]);
  });
  it("300 rural at ANC 4, month of the event", () => {
    const four = ev("a", "ANC", "2026-11-05", { visitNumber: 4 });
    const lines = deriveClaimLines([...three, four], [b], MONTH);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ itemCode: "JSY_ANC", amount: 300, month: MONTH, triggerEventIds: [four.id], status: "ready" });
    expect(lines[0].proofRequired).toEqual(["MCP card ANC page"]);
    expect(deriveClaimLines([...three, four], [b], "2026-10")).toEqual([]);
  });
  it("200 urban", () => {
    const four = ev("a", "ANC", "2026-11-05", { visitNumber: 4 });
    expect(deriveClaimLines([four], [b], MONTH, { area: "urban" })[0].amount).toBe(200);
  });
  it("paid once per pregnancy even with ANC 5", () => {
    const evs = [...three, ev("a", "ANC", "2026-11-05", { visitNumber: 4 }), ev("a", "ANC", "2026-11-20", { visitNumber: 5 })];
    expect(codes(deriveClaimLines(evs, [b], MONTH))).toEqual(["JSY_ANC"]);
    expect(deriveClaimLines(evs, [b], "2026-11").length + deriveClaimLines(evs, [b], "2026-12").length).toBe(1);
  });
  it("ancVisitsRequired is configurable", () => {
    expect(codes(deriveClaimLines(three, [b], "2026-10", { ancVisitsRequired: 3 }))).toEqual(["JSY_ANC"]);
  });
  it("ANC 2 of 4 is in progress, ANC 4 is not", () => {
    const ip = findInProgress(three, [b]);
    expect(ip).toEqual([{ itemCode: "JSY_ANC", beneficiaryId: "a", done: 3, required: 4, remaining: [4] }]);
    expect(findInProgress([...three, ev("a", "ANC", "2026-11-05", { visitNumber: 4 })], [b])).toEqual([]);
  });
});

describe("JSY_DELIVERY", () => {
  it("300 when event recorded, once", () => {
    const b = ben("d", { category: "mother_newborn", deliveryDate: "2026-11-10", deliveryPlace: "institutional" });
    const evs = [ev("d", "JSY_DELIVERY", "2026-11-10"), ev("d", "JSY_DELIVERY", "2026-11-10")];
    const lines = deriveClaimLines(evs, [b], MONTH);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ itemCode: "JSY_DELIVERY", amount: 300 });
    expect(lines[0].proofRequired).toEqual(["Discharge slip"]);
  });
  it("earned but not claimed for institutional delivery without the event", () => {
    const b = ben("d", { category: "mother_newborn", deliveryDate: "2026-11-10", deliveryPlace: "institutional" });
    const home = ben("h", { category: "mother_newborn", deliveryDate: "2026-11-10", deliveryPlace: "home" });
    const u = findUnclaimed([], [b, home], TODAY);
    expect(u.filter((x) => x.kind === "JSY_DELIVERY").map((x) => x.beneficiaryId)).toEqual(["d"]);
    expect(findUnclaimed([ev("d", "JSY_DELIVERY", "2026-11-10")], [b], TODAY)).toEqual([]);
  });
});

describe("HBNC", () => {
  const dd = "2026-10-01";
  const mother = ben("m", { category: "mother_newborn", deliveryDate: dd, deliveryPlace: "institutional" });
  const visits = (days: number[], who = "m") => days.map((d) => ev(who, "HBNC", addDays(dd, d), { visitDay: d }));
  it("6 of 6 gives one 250 line in the month of the last visit", () => {
    const evs = visits([3, 7, 14, 21, 28, 42]);
    const lines = deriveClaimLines(evs, [mother], "2026-11");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ itemCode: "HBNC", amount: 250, month: "2026-11" });
    expect(lines[0].triggerEventIds).toHaveLength(6);
    expect(deriveClaimLines(evs, [mother], "2026-10")).toEqual([]);
  });
  it("5 of 6 gives no line but is in progress", () => {
    const evs = visits([3, 7, 14, 21, 28]);
    expect(deriveClaimLines(evs, [mother], "2026-10")).toEqual([]);
    expect(deriveClaimLines(evs, [mother], "2026-11")).toEqual([]);
    expect(findInProgress(evs, [mother])).toEqual([{ itemCode: "HBNC", beneficiaryId: "m", done: 5, required: 6, remaining: [42] }]);
  });
  it("home delivery needs seven visits including day 1", () => {
    const home = ben("h", { category: "mother_newborn", deliveryDate: dd, deliveryPlace: "home" });
    const six = visits([3, 7, 14, 21, 28, 42], "h");
    expect(deriveClaimLines(six, [home], "2026-11")).toEqual([]);
    expect(findInProgress(six, [home])[0]).toMatchObject({ done: 6, required: 7, remaining: [1] });
    const seven = [...six, ev("h", "HBNC", addDays(dd, 1), { visitDay: 1 })];
    expect(codes(deriveClaimLines(seven, [home], "2026-11"))).toEqual(["HBNC"]);
  });
  it("duplicate visit events do not double count", () => {
    const evs = [...visits([3, 3, 3, 7, 7])];
    expect(findInProgress(evs, [mother])[0].done).toBe(2);
  });
  it("visitNumber maps to the day when visitDay is missing", () => {
    const evs = [1, 2, 3, 4, 5, 6].map((k) => ev("m", "HBNC", "2026-10-20", { visitNumber: k }));
    expect(codes(deriveClaimLines(evs, [mother], "2026-10"))).toEqual(["HBNC"]);
  });
  it("earned but not claimed when only day 42 is missing and has passed", () => {
    const evs = visits([3, 7, 14, 21, 28]);
    const u = findUnclaimed(evs, [mother], TODAY).filter((x) => x.kind === "HBNC_DAY42");
    expect(u).toHaveLength(1);
    expect(u[0]).toMatchObject({ amount: 250, dueDate: "2026-11-12", suggestedEvent: { service: "HBNC", visitDay: 42, lateEntry: true } });
    expect(findUnclaimed(visits([3, 7, 14, 21]), [mother], TODAY).some((x) => x.kind === "HBNC_DAY42")).toBe(false);
    expect(findUnclaimed(evs, [mother], "2026-11-10").some((x) => x.kind === "HBNC_DAY42")).toBe(false);
  });
});

describe("HBYC_VISIT", () => {
  const child = ben("c", { category: "child", childDob: "2026-02-27" });
  it("one 50 line per due month, not for other ages", () => {
    const evs = [ev("c", "HBYC", "2026-05-27", { childAgeMonths: 3 }), ev("c", "HBYC", "2026-11-20", { childAgeMonths: 9 }), ev("c", "HBYC", "2026-09-01", { childAgeMonths: 7 })];
    expect(deriveClaimLines(evs, [child], "2026-05").map((l) => l.amount)).toEqual([50]);
    expect(deriveClaimLines(evs, [child], MONTH)).toHaveLength(1);
    expect(deriveClaimLines(evs, [child], "2026-09")).toEqual([]);
  });
  it("max 5 lines across 3, 6, 9, 12, 15", () => {
    const evs = [3, 6, 9, 12, 15, 18].map((m) => ev("c", "HBYC", addMonths("2026-02-27", m), { childAgeMonths: m }));
    const lines = [...new Set(evs.map((e) => e.date.slice(0, 7)))].flatMap((m) => deriveClaimLines(evs, [child], m));
    expect(lines).toHaveLength(5);
  });
  it("age is worked out from date of birth when missing", () => {
    expect(codes(deriveClaimLines([ev("c", "HBYC", "2026-11-27")], [child], MONTH))).toEqual(["HBYC_VISIT"]);
  });
  it("missed due month by more than 7 days is earned but not claimed", () => {
    const u = findUnclaimed([ev("c", "HBYC", "2026-05-27", { childAgeMonths: 3 })], [child], TODAY).filter((x) => x.kind === "HBYC_MISSED");
    expect(u.map((x) => x.suggestedEvent.childAgeMonths)).toEqual([6]);
    const within = findUnclaimed([], [ben("c2", { category: "child", childDob: "2026-02-22" })], "2026-05-28");
    expect(within).toEqual([]);
    const past = findUnclaimed([], [ben("c2", { category: "child", childDob: "2026-02-22" })], "2026-06-01");
    expect(past).toHaveLength(1);
  });
});

describe("immunisation", () => {
  it("FULL_IMMUNISATION 100 before 12 months, once", () => {
    const c = ben("c", { category: "child", childDob: "2026-01-01" });
    const evs = [ev("c", "IMMUNISATION", "2026-11-20", { vaccine: "full" }), ev("c", "IMMUNISATION", "2026-11-21", { vaccine: "full" })];
    const lines = deriveClaimLines(evs, [c], MONTH);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ itemCode: "FULL_IMMUNISATION", amount: 100 });
  });
  it("not paid as FULL at 12 months or more", () => {
    const c = ben("c", { category: "child", childDob: "2025-11-20" });
    expect(codes(deriveClaimLines([ev("c", "IMMUNISATION", "2026-11-25", { vaccine: "full" })], [c], MONTH))).toEqual(["COMPLETE_IMMUNISATION_1_2"]);
  });
  it("COMPLETE_IMMUNISATION_1_2 75 between 12 and 24 months only", () => {
    const c = ben("c", { category: "child", childDob: "2025-05-01" });
    const l = deriveClaimLines([ev("c", "IMMUNISATION", "2026-11-25", { vaccine: "full" })], [c], MONTH);
    expect(l[0]).toMatchObject({ itemCode: "COMPLETE_IMMUNISATION_1_2", amount: 75 });
    const old = ben("o", { category: "child", childDob: "2024-01-01" });
    expect(deriveClaimLines([ev("o", "IMMUNISATION", "2026-11-25", { vaccine: "full" })], [old], MONTH)).toEqual([]);
  });
  it("a single vaccine is not full immunisation", () => {
    const c = ben("c", { category: "child", childDob: "2026-01-01" });
    expect(deriveClaimLines([ev("c", "IMMUNISATION", "2026-11-20", { vaccine: "BCG" })], [c], MONTH)).toEqual([]);
  });
});

describe("TB", () => {
  const tb = ben("t", { category: "tb", tbStartDate: "2026-05-01", tbExpectedEndDate: "2026-11-20" });
  it("TB_COMPLETION 1000 once per patient", () => {
    const evs = [ev("t", "TB_COMPLETION", "2026-11-20"), ev("t", "TB_COMPLETION", "2026-11-21")];
    const lines = deriveClaimLines(evs, [tb], MONTH);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ itemCode: "TB_COMPLETION", amount: 1000 });
  });
  it("earned but not claimed after the expected end date, gone once confirmed", () => {
    const u = findUnclaimed([], [tb], TODAY);
    expect(u).toHaveLength(1);
    expect(u[0]).toMatchObject({ kind: "TB_COMPLETION", amount: 1000, dueDate: "2026-11-20" });
    expect(u[0].prompt.en).toContain("20 Nov");
    expect(findUnclaimed([ev("t", "TB_COMPLETION", "2026-11-20")], [tb], TODAY)).toEqual([]);
    expect(findUnclaimed([], [tb], "2026-11-20")).toEqual([]);
  });
});

describe("NIKSHAY_SEEDING", () => {
  const tb = ben("t", { category: "tb", tbStartDate: "2026-11-01" });
  it("50 with no proof when within 15 days, inclusive", () => {
    const l = deriveClaimLines([ev("t", "NIKSHAY_SEEDING", "2026-11-16")], [tb], MONTH);
    expect(l[0]).toMatchObject({ itemCode: "NIKSHAY_SEEDING", amount: 50, proofRequired: [] });
    expect(findMissingProof(l, [])).toEqual([]);
  });
  it("no line on day 16", () => {
    expect(deriveClaimLines([ev("t", "NIKSHAY_SEEDING", "2026-11-17")], [tb], MONTH)).toEqual([]);
  });
  it("no line without a TB course start date", () => {
    expect(deriveClaimLines([ev("x", "NIKSHAY_SEEDING", "2026-11-17")], [ben("x", { category: "tb" })], MONTH)).toEqual([]);
  });
});

describe("PPIUCD_ESCORT", () => {
  it("300 per case", () => {
    const b = ben("p", { category: "mother_newborn" });
    const evs = [ev("p", "PPIUCD", "2026-11-10"), ev("p", "PPIUCD", "2026-11-10")];
    const l = deriveClaimLines(evs, [b], MONTH);
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ itemCode: "PPIUCD_ESCORT", amount: 300, proofRequired: ["Facility record"] });
  });
});

describe("idempotence, boundaries, duplicates", () => {
  const b = ben("a");
  const evs = [1, 2, 3, 4].map((k) => ev("a", "ANC", "2026-11-0" + k, { visitNumber: k }));
  it("same events give the same lines, any order", () => {
    const one = deriveClaimLines(evs, [b], MONTH);
    const two = deriveClaimLines([...evs].reverse(), [b], MONTH);
    expect(two).toEqual(one);
    expect(deriveClaimLines(evs, [b], MONTH)).toEqual(one);
  });
  it("existing lines suppress duplicates, merge is stable", () => {
    const one = deriveClaimLines(evs, [b], MONTH);
    expect(deriveClaimLines(evs, [b], MONTH, undefined, one)).toEqual([]);
    const merged = mergeClaimLines(one, deriveClaimLines(evs, [b], MONTH));
    expect(merged).toHaveLength(1);
    expect(mergeClaimLines(merged, merged)).toHaveLength(1);
  });
  it("an existing line from an earlier month blocks a new one", () => {
    const old: ClaimLine = { id: "x", itemCode: "JSY_ANC", beneficiaryId: "a", month: "2026-10", amount: 300, triggerEventIds: [], proofRequired: [], status: "approved", updatedAt: 0 };
    expect(deriveClaimLines(evs, [b], MONTH, undefined, [old])).toEqual([]);
  });
  it("month boundaries: 30 Nov belongs to Nov, 1 Dec to Dec", () => {
    const last = ev("a", "ANC", "2026-11-30", { visitNumber: 4 });
    const next = ev("z", "ANC", "2026-12-01", { visitNumber: 4 });
    const z = ben("z");
    expect(deriveClaimLines([last, next], [b, z], "2026-11").map((l) => l.beneficiaryId)).toEqual(["a"]);
    expect(deriveClaimLines([last, next], [b, z], "2026-12").map((l) => l.beneficiaryId)).toEqual(["z"]);
  });
  it("addMonths clamps month ends", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("events for unknown beneficiaries are ignored", () => {
    expect(deriveClaimLines([ev("nobody", "JSY_DELIVERY", "2026-11-01")], [b], MONTH)).toEqual([]);
  });
});

describe("nextDueVisits", () => {
  it("HBNC: next day and home delivery starts at day 1", () => {
    const inst = ben("i", { category: "mother_newborn", deliveryDate: "2026-11-20", deliveryPlace: "institutional" });
    const home = ben("h", { category: "mother_newborn", deliveryDate: "2026-11-20", deliveryPlace: "home" });
    const evs = [ev("i", "HBNC", "2026-11-23", { visitDay: 3 })];
    const due = nextDueVisits(evs, [inst, home], TODAY);
    expect(due.find((d) => d.beneficiaryId === "i")).toMatchObject({ service: "HBNC", number: 7, dueDate: "2026-11-27", overdue: false, daysUntil: 0 });
    expect(due.find((d) => d.beneficiaryId === "h")).toMatchObject({ number: 1, dueDate: "2026-11-21", overdue: true, daysUntil: -6 });
  });
  it("HBNC days run 3,7,14,21,28,42 and then stop", () => {
    const m = ben("m", { category: "mother_newborn", deliveryDate: "2026-10-01", deliveryPlace: "institutional" });
    const seq: number[] = [];
    const evs: VisitEvent[] = [];
    for (let i = 0; i < 7; i++) {
      const d = nextDueVisits(evs, [m], TODAY)[0];
      if (!d) break;
      seq.push(d.number);
      evs.push(ev("m", "HBNC", d.dueDate as string, { visitDay: d.number }));
    }
    expect(seq).toEqual([3, 7, 14, 21, 28, 42]);
  });
  it("HBYC: current or upcoming month, skipping long-passed ones", () => {
    const c = ben("c", { category: "child", childDob: "2026-02-27" });
    const d = nextDueVisits([ev("c", "HBYC", "2026-05-27", { childAgeMonths: 3 })], [c], TODAY);
    expect(d[0]).toMatchObject({ service: "HBYC", number: 9, dueDate: "2026-11-27", overdue: false });
  });
  it("ANC: next number 1 to 4, then none", () => {
    const p = ben("p");
    expect(nextDueVisits([], [p], TODAY)[0]).toMatchObject({ service: "ANC", number: 1, dueDate: undefined, overdue: false });
    const three = [1, 2, 3].map((k) => ev("p", "ANC", "2026-10-01", { visitNumber: k }));
    expect(nextDueVisits(three, [p], TODAY)[0].number).toBe(4);
    expect(nextDueVisits([...three, ev("p", "ANC", "2026-11-01", { visitNumber: 4 })], [p], TODAY)).toEqual([]);
  });
});

describe("proof and summary", () => {
  const line = (id: string, amount: number, status: ClaimLine["status"], proofRequired: string[] = ["x"], month = MONTH): ClaimLine => ({
    id, itemCode: "JSY_ANC", beneficiaryId: id, month, amount, triggerEventIds: [], proofRequired, status, updatedAt: 0,
  });
  const proof = (claimLineId: string): Proof => ({ id: `p-${claimLineId}`, claimLineId, kind: "photo", takenAt: 0 });
  it("missing proof lists what is still needed", () => {
    const lines = [line("a", 300, "ready", ["p1", "p2"]), line("b", 100, "ready")];
    const m = findMissingProof(lines, [proof("a"), proof("b")]);
    expect(m.map((x) => [x.line.id, x.missing])).toEqual([["a", ["p2"]]]);
  });
  it("summary total equals the sum of its lines, other months excluded", () => {
    const lines = [line("a", 300, "approved"), line("b", 250, "ready"), line("c", 1000, "submitted"), line("old", 999, "approved", ["x"], "2026-10")];
    const s = monthSummary(lines, [proof("a"), proof("b")], MONTH);
    expect(s.total).toBe(lines.filter((l) => l.month === MONTH).reduce((t, l) => t + l.amount, 0));
    expect(s).toMatchObject({ total: 1550, approved: 300, pending: 1250, missingProofAmount: 1000, missingProofCount: 1, lineCount: 3 });
  });
  it("empty month is all zero", () => {
    expect(monthSummary([], [], MONTH)).toMatchObject({ total: 0, approved: 0, pending: 0, missingProofAmount: 0 });
  });
});
