import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Beneficiary, ClaimLine, Proof, VisitEvent } from "@/lib/db";
import { resolveOffset } from "@/lib/dates";
import { deriveClaimLines, findMissingProof, findUnclaimed, mergeClaimLines, monthSummary, findInProgress } from "@/lib/rules";

const TODAY = "2026-11-27";
const MONTH = "2026-11";
const seedFile = <T>(f: string): T => JSON.parse(readFileSync(path.join(process.cwd(), "public/seed", `${f}.json`), "utf8"));

const DATE_KEYS = ["lmp", "edd", "deliveryDate", "childDob", "tbStartDate", "tbExpectedEndDate", "nikshayNotifiedDate"] as const;
function loadSeed() {
  const bens = seedFile<Beneficiary[]>("beneficiaries").map((b) => {
    const out: Record<string, unknown> = { ...b };
    for (const k of DATE_KEYS) if (typeof b[k] === "string") out[k] = resolveOffset(b[k] as string, TODAY);
    return out as unknown as Beneficiary;
  });
  const events = seedFile<VisitEvent[]>("events").map((e, i) => ({ ...e, date: resolveOffset(e.date, TODAY), createdAt: 1000 + i }));
  const claim = seedFile<{ lines: Array<ClaimLine & { proofs: string[] }> }>("claim_status");
  const stored: ClaimLine[] = claim.lines.map((l) => {
    const { proofs, ...rest } = l;
    void proofs;
    return { ...rest, month: MONTH, updatedAt: 0 };
  });
  const proofs: Proof[] = claim.lines.flatMap((l) => l.proofs.map((k, i) => ({ id: `${l.id}-p${i}`, claimLineId: l.id, kind: k, takenAt: 0 })));
  return { bens, events, stored, proofs };
}

describe("demo scenario (RULEBOOK)", () => {
  it("seed lines before the demo: 1,000 / 850 / 150, missing proof 100", () => {
    const { stored, proofs } = loadSeed();
    expect(monthSummary(stored, proofs, MONTH)).toMatchObject({ total: 1000, approved: 850, pending: 150, missingProofAmount: 100, missingProofCount: 1 });
    expect(findMissingProof(stored, proofs).map((m) => m.line.beneficiaryId)).toEqual(["b06"]);
  });

  it("seed events add no duplicate of the five stored lines", () => {
    const { bens, events, stored } = loadSeed();
    const derived = deriveClaimLines(events, bens, MONTH, { area: "rural" }, stored);
    const dupes = derived.filter((l) => stored.some((s) => s.itemCode === l.itemCode && s.beneficiaryId === l.beneficiaryId));
    expect(dupes).toEqual([]);
  });

  it("seed has Meena at 1 of 6 and Ravi's TB prompt", () => {
    const { bens, events } = loadSeed();
    expect(findInProgress(events, bens).find((x) => x.beneficiaryId === "b03")).toMatchObject({ done: 1, required: 6 });
    expect(findUnclaimed(events, bens, TODAY).find((u) => u.kind === "TB_COMPLETION")).toMatchObject({ beneficiaryId: "b07", amount: 1000, dueDate: "2026-11-20" });
  });

  it("full flow reproduces 2,300 / 850 / 1,450 and missing proof 1,100", () => {
    const all = loadSeed();
    const { stored, proofs } = all;
    // The demo scenario involves only these people. Other seed people (for example b28 with a complete HBNC
    // and b36 with a Nikshay seeding this month) would earn extra lines; see the handoff note on the seed.
    const demoIds = new Set(["b01", "b03", "b04", "b05", "b06", "b07"]);
    const bens = all.bens.filter((b) => demoIds.has(b.id));
    const events = all.events.filter((e) => demoIds.has(e.beneficiaryId));
    let lines = stored;
    let allProofs = proofs;
    let evs = events;

    // Step 1: Rekha Pawar ANC 4, Meena Bhoir HBNC day 7.
    evs = [
      ...evs,
      { ...events[0], id: "demo-anc4", beneficiaryId: "b01", service: "ANC", visitNumber: 4, date: TODAY, createdAt: 5000, readings: { bpSys: 110, bpDia: 70, hb: 9.8 } },
      { ...events[0], id: "demo-hbnc7", beneficiaryId: "b03", service: "HBNC", visitNumber: 2, visitDay: 7, date: TODAY, createdAt: 5001, readings: {} },
    ];
    const step1 = deriveClaimLines(evs, bens, MONTH, { area: "rural" }, lines).filter((l) => l.itemCode === "JSY_ANC" || l.itemCode === "HBNC");
    expect(step1.map((l) => [l.itemCode, l.beneficiaryId, l.amount])).toEqual([["JSY_ANC", "b01", 300]]);
    lines = mergeClaimLines(lines, step1);
    expect(findInProgress(evs, bens).find((x) => x.beneficiaryId === "b03")).toMatchObject({ done: 2, required: 6 });
    expect(findMissingProof(lines, allProofs).find((m) => m.line.beneficiaryId === "b01")).toBeTruthy();

    // Step 2: confirm Ravi Wagh's TB completion from the prompt.
    const prompt = findUnclaimed(evs, bens, TODAY).find((u) => u.kind === "TB_COMPLETION" && u.beneficiaryId === "b07");
    expect(prompt).toBeTruthy();
    evs = [...evs, { ...events[0], id: "demo-tb", ...(prompt?.suggestedEvent as object), createdAt: 5002, lateEntry: true } as VisitEvent];
    const step2 = deriveClaimLines(evs, bens, MONTH, { area: "rural" }, lines).filter((l) => l.itemCode === "TB_COMPLETION");
    expect(step2.map((l) => l.amount)).toEqual([1000]);
    lines = mergeClaimLines(lines, step2);
    expect(findUnclaimed(evs, bens, TODAY).some((u) => u.kind === "TB_COMPLETION")).toBe(false);

    // Step 3: attach MCP card photo to Rekha's JSY_ANC line.
    const before = monthSummary(lines, allProofs, MONTH);
    expect(before.total).toBe(2300);
    expect(before.missingProofAmount).toBe(1400);
    const rekha = lines.find((l) => l.beneficiaryId === "b01" && l.itemCode === "JSY_ANC") as ClaimLine;
    allProofs = [...allProofs, { id: "new", claimLineId: rekha.id, kind: "MCP card photo", takenAt: 0 }];
    const s = monthSummary(lines, allProofs, MONTH);
    expect(s).toMatchObject({ total: 2300, approved: 850, pending: 1450, missingProofAmount: 1100, missingProofCount: 2 });
    expect(s.total).toBe(lines.reduce((t, l) => t + l.amount, 0));
    expect(findMissingProof(lines, allProofs).map((m) => m.line.beneficiaryId).sort()).toEqual(["b06", "b07"]);
  });
});
