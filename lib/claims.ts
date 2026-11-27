import type { ClaimLine, EkBaarDB, Proof, Settings, VisitEvent } from "@/lib/db";
import { saveEvent, type SaveOutcome } from "@/lib/visits";
import type { Unclaimed } from "@/lib/rules";

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Confirm an earned-but-not-claimed prompt: saves the late-entry event and its claim line (money from lib/rules only). */
export function confirmUnclaimed(db: EkBaarDB, u: Unclaimed, settings: Settings | undefined): Promise<SaveOutcome> {
  const s = u.suggestedEvent;
  const event: VisitEvent = {
    id: `e${uid()}`,
    beneficiaryId: s.beneficiaryId,
    service: s.service,
    visitNumber: s.visitNumber,
    visitDay: s.visitDay,
    childAgeMonths: s.childAgeMonths,
    vaccine: s.vaccine,
    readings: {},
    date: s.date,
    rawText: "",
    sourceQuotes: {},
    engine: "rules",
    lateEntry: true,
    createdAt: Date.now(),
  };
  return saveEvent(db, event, settings);
}

/** Shrinks a phone photo (often 4 to 8 MB) to at most `max` px on the long side as JPEG before it is stored. */
export async function downscaleImage(file: Blob, max = 1280, quality = 0.8): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * k));
    const h = Math.max(1, Math.round(bmp.height * k));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const out = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    return out ?? file;
  } catch {
    return file;
  }
}

/**
 * Attach a proof photo to a claim line. The line is stored first (derived lines only live in memory until now),
 * so the proof's claimLineId always points at a real row. ANM side: read proofs with db.proofs.where("claimLineId").equals(id).
 */
export async function attachProof(db: EkBaarDB, line: ClaimLine, kind: string, file: Blob): Promise<Proof> {
  const blob = await downscaleImage(file);
  const proof: Proof = { id: `p${uid()}`, claimLineId: line.id, kind, blob, takenAt: Date.now() };
  await db.transaction("rw", db.claimLines, db.proofs, db.syncQueue, async () => {
    if (!(await db.claimLines.get(line.id))) await db.claimLines.put({ ...line, updatedAt: Date.now() });
    await db.proofs.put(proof);
    await db.syncQueue.put({ id: `s${uid()}`, type: "proof", payload: { claimLineId: line.id, proofId: proof.id }, createdAt: Date.now() });
  });
  return proof;
}

/** Send ready lines to the ANM: status becomes "submitted", one syncQueue item is added. Returns how many were sent. */
export async function sendToAnm(db: EkBaarDB, lines: ClaimLine[]): Promise<number> {
  const ready = lines.filter((l) => l.status === "ready");
  if (!ready.length) return 0;
  const now = Date.now();
  await db.transaction("rw", db.claimLines, db.syncQueue, async () => {
    await db.claimLines.bulkPut(ready.map((l) => ({ ...l, status: "submitted" as const, updatedAt: now })));
    await db.syncQueue.put({ id: `s${uid()}`, type: "claim", payload: { lineIds: ready.map((l) => l.id) }, createdAt: now });
  });
  return ready.length;
}

/**
 * ANM side: set a line's status and optional remark ("approved" or "query"). Pass the line as shown (derived lines are stored on first write).
 */
export async function setLineStatus(db: EkBaarDB, line: ClaimLine, status: ClaimLine["status"], anmRemark?: string): Promise<void> {
  await db.transaction("rw", db.claimLines, db.syncQueue, async () => {
    const cur = (await db.claimLines.get(line.id)) ?? line;
    await db.claimLines.put({ ...cur, status, anmRemark: anmRemark ?? cur.anmRemark, updatedAt: Date.now() });
    await db.syncQueue.put({ id: `s${uid()}`, type: "review", payload: { lineId: line.id, status }, createdAt: Date.now() });
  });
}
