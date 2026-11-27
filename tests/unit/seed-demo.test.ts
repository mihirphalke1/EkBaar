import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Beneficiary, ClaimLine, Proof, VisitEvent } from "@/lib/db";
import { resolveOffset } from "@/lib/dates";
import { deriveClaimLines, findUnclaimed, mergeClaimLines, monthSummary } from "@/lib/rules";

const TODAY = "2026-11-27";
const MONTH = "2026-11";
const seedFile = <T>(f: string): T => JSON.parse(readFileSync(path.join(process.cwd(), "public/seed", `${f}.json`), "utf8"));
const DATE_KEYS = ["lmp", "edd", "deliveryDate", "childDob", "tbStartDate", "tbExpectedEndDate", "nikshayNotifiedDate"] as const;

function load() {
  const bens = seedFile<Beneficiary[]>("beneficiaries").map((b) => {
    const out: Record<string, unknown> = { ...b };
    for (const k of DATE_KEYS) if (typeof b[k] === "string") out[k] = resolveOffset(b[k] as string, TODAY);
    return out as unknown as Beneficiary;
  });
  const events = seedFile<VisitEvent[]>("events").map((e, i) => ({ ...e, date: resolveOffset(e.date, TODAY), createdAt: 1000 + i }));
  const claim = seedFile<{ lines: Array<ClaimLine & { proofs: string[] }> }>("claim_status");
  const stored: ClaimLine[] = claim.lines.map(({ proofs: _p, ...l }) => ({ ...l, month: MONTH, updatedAt: 0 }));
  const proofs: Proof[] = claim.lines.flatMap((l) => l.proofs.map((k, i) => ({ id: `${l.id}-p${i}`, claimLineId: l.id, kind: k, takenAt: 0 })));
  return { bens, events, stored, proofs };
}

describe("real seed at the default demo today", () => {
  it("deriving from ALL seed events gives 1,000 / 850 / 150 before the demo", () => {
    const { bens, events, stored, proofs } = load();
    const lines = mergeClaimLines(stored, deriveClaimLines(events, bens, MONTH, { area: "rural" }, stored));
    expect(lines).toHaveLength(5);
    expect(monthSummary(lines, proofs, MONTH)).toMatchObject({ total: 1000, approved: 850, pending: 150, missingProofAmount: 100 });
  });

  it("earned-but-not-claimed is Ravi's TB completion, plus only Meena's delivery", () => {
    const { bens, events } = load();
    const prompts = findUnclaimed(events, bens, TODAY, { area: "rural" }).map((u) => `${u.kind}:${u.beneficiaryId}`);
    expect(prompts.sort()).toEqual(["JSY_DELIVERY:b03", "TB_COMPLETION:b07"]);
  });
});
