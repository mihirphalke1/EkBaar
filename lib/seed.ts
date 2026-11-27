import { getDb, type Beneficiary, type Proof, type EkBaarDB, type Settings, type VisitEvent } from "./db";
import { demoToday, resolveOffset, seedAnchor } from "./dates";

const DATE_KEYS = ["lmp", "edd", "deliveryDate", "childDob", "tbStartDate", "tbExpectedEndDate", "nikshayNotifiedDate"] as const;

async function load<T>(name: string): Promise<T> {
  const res = await fetch(`/seed/${name}.json`);
  if (!res.ok) throw new Error(`seed ${name} failed`);
  return res.json() as Promise<T>;
}

function placeholderProof(label: string): Promise<Blob | undefined> {
  if (typeof document === "undefined") return Promise.resolve(undefined);
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 200;
  const g = c.getContext("2d");
  if (!g) return Promise.resolve(undefined);
  g.fillStyle = "#f1f0ea";
  g.fillRect(0, 0, 320, 200);
  g.strokeStyle = "#0b5d4b";
  g.strokeRect(8, 8, 304, 184);
  g.fillStyle = "#1c2230";
  g.font = "20px sans-serif";
  g.fillText(label, 24, 100);
  return new Promise((resolve) => c.toBlob((b) => resolve(b ?? undefined), "image/png"));
}

/** Writes all seed data into an empty database. Returns the beneficiary count. */
export async function seedDatabase(db: EkBaarDB = getDb(), pin?: string | null): Promise<number> {
  const today = seedAnchor(demoToday(pin));
  const [bens, events, claim, settings] = await Promise.all([
    load<Beneficiary[]>("beneficiaries"),
    load<VisitEvent[]>("events"),
    load<{ lines: Array<Record<string, unknown> & { id: string; proofs: string[] }> }>("claim_status"),
    load<Omit<Settings, "id">>("settings"),
  ]);
  const now = Date.now();
  const month = today.slice(0, 7);
  const lines = claim.lines.map((l) => {
    const line: Record<string, unknown> = { ...l, month, updatedAt: now };
    delete line.proofs;
    return line;
  });
  const proofs: Proof[] = [];
  for (const l of claim.lines) {
    for (const [i, label] of l.proofs.entries()) {
      proofs.push({ id: `${l.id}-p${i}`, claimLineId: l.id, kind: label, blob: await placeholderProof(label), takenAt: now });
    }
  }
  await db.transaction("rw", db.tables, async () => {
    await db.beneficiaries.bulkPut(
      bens.map((b) => {
        const out: Record<string, unknown> = { ...b };
        for (const k of DATE_KEYS) if (typeof b[k] === "string") out[k] = resolveOffset(b[k] as string, today);
        return out as unknown as Beneficiary;
      }),
    );
    await db.events.bulkPut(events.map((e) => ({ ...e, date: resolveOffset(e.date, today), createdAt: now })));
    await db.claimLines.bulkPut(lines as never);
    await db.proofs.bulkPut(proofs);
    await db.settings.put({ ...settings, id: "main", demoToday: today, seededAt: now });
  });
  return bens.length;
}

/** First load only: seeds when the settings row is missing. Returns true if it seeded. */
export async function ensureSeeded(db: EkBaarDB = getDb(), pin?: string | null): Promise<boolean> {
  if (await db.settings.get("main")) return false;
  await seedDatabase(db, pin);
  return true;
}

/** "Reset demo data": wipe every table and seed again. */
export async function resetDemoData(db: EkBaarDB = getDb(), pin?: string | null): Promise<number> {
  await db.transaction("rw", db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });
  return seedDatabase(db, pin);
}
