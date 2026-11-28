import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Beneficiary, ClaimLine, Proof, VisitEvent } from "@/lib/db";
import { demoToday, resolveOffset, seedAnchor } from "@/lib/dates";
import { deriveClaimLines, findInProgress, findUnclaimed, mergeClaimLines, monthSummary } from "@/lib/rules";

const seedFile = <T>(f: string): T => JSON.parse(readFileSync(path.join(process.cwd(), "public/seed", `${f}.json`), "utf8"));
const DATE_KEYS = ["lmp", "edd", "deliveryDate", "childDob", "tbStartDate", "tbExpectedEndDate", "nikshayNotifiedDate"] as const;

function load(real: string) {
  const TODAY = seedAnchor(demoToday(real));
  const MONTH = TODAY.slice(0, 7);
  const bens = seedFile<Beneficiary[]>("beneficiaries").map((b) => {
    const out: Record<string, unknown> = { ...b };
    for (const k of DATE_KEYS) if (typeof b[k] === "string") out[k] = resolveOffset(b[k] as string, TODAY);
    return out as unknown as Beneficiary;
  });
  const events = seedFile<VisitEvent[]>("events").map((e, i) => ({ ...e, date: resolveOffset(e.date, TODAY), createdAt: 1000 + i }));
  const claim = seedFile<{ lines: Array<ClaimLine & { proofs: string[] }> }>("claim_status");
  const stored: ClaimLine[] = claim.lines.map(({ proofs: _p, ...l }) => ({ ...l, month: MONTH, updatedAt: 0 })); // eslint-disable-line @typescript-eslint/no-unused-vars
  const proofs: Proof[] = claim.lines.flatMap((l) => l.proofs.map((k, i) => ({ id: `${l.id}-p${i}`, claimLineId: l.id, kind: k, takenAt: 0 })));
  return { bens, events, stored, proofs, TODAY, MONTH };
}

function datesIn(y: number, m: number): string[] {
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`);
}
const DATES = [...datesIn(2026, 11), ...datesIn(2026, 12), ...datesIn(2027, 1), ...datesIn(2027, 2), "2028-02-29"];

describe("real seed gives the RULEBOOK demo scenario on any date", () => {
  it.each(DATES)("%s: 1,000 / 850 / 150 before the demo, Ravi first", (real) => {
    const { bens, events, stored, proofs, TODAY, MONTH } = load(real);
    const lines = mergeClaimLines(stored, deriveClaimLines(events, bens, MONTH, { area: "rural" }, stored));
    expect(lines).toHaveLength(5);
    expect(monthSummary(lines, proofs, MONTH)).toMatchObject({ total: 1000, approved: 850, pending: 150, missingProofAmount: 100 });
    const prompts = findUnclaimed(events, bens, TODAY, { area: "rural" }).map((u) => `${u.kind}:${u.beneficiaryId}`);
    expect([...prompts].sort()).toEqual(["JSY_DELIVERY:b03", "TB_COMPLETION:b07"]);
    const ravi = findUnclaimed(events, bens, TODAY, { area: "rural" }).find((u) => u.beneficiaryId === "b07");
    expect(ravi?.suggestedEvent.date.slice(0, 7)).toBe(MONTH);
  });

  it.each(DATES)("%s: golden path ends 2,300 / 850 / 1,450", (real) => {
    const { bens, events, stored, proofs, TODAY, MONTH } = load(real);
    const ravi = findUnclaimed(events, bens, TODAY, { area: "rural" }).find((u) => u.beneficiaryId === "b07")!;
    const add = (id: string, beneficiaryId: string, service: VisitEvent["service"], extra: Partial<VisitEvent>) =>
      events.push({ id, beneficiaryId, service, date: TODAY, readings: {}, rawText: "", sourceQuotes: {}, engine: "rules", lateEntry: false, createdAt: 5000, ...extra } as VisitEvent);
    add("g1", "b01", "ANC", { visitNumber: 4 });
    add("g2", "b03", "HBNC", { visitNumber: 2, visitDay: 7 });
    add("g3", "b07", "TB_COMPLETION", { date: ravi.suggestedEvent.date, lateEntry: true });
    const lines = mergeClaimLines(stored, deriveClaimLines(events, bens, MONTH, { area: "rural" }, stored));
    const withProof = [...proofs, { id: "gp", claimLineId: "JSY_ANC:b01", kind: "MCP card", takenAt: 0 } as Proof];
    expect(monthSummary(lines, withProof, MONTH)).toMatchObject({ total: 2300, approved: 850, pending: 1450, missingProofAmount: 1100 });
    expect(findInProgress(events, bens, { area: "rural" }).find((p) => p.beneficiaryId === "b03")).toMatchObject({ done: 2, required: 6 });
  });
});
