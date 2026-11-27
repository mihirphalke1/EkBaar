import {
  deriveClaimLines, mergeClaimLines, lineKey, monthOf,
} from "@/lib/rules";
import type { Beneficiary, ClaimLine, EkBaarDB, Service, Settings, VisitEvent } from "@/lib/db";
import type { DraftEvent, ParseResult } from "@/lib/parser";

/** One unconfirmed event waiting for "Haan, sahi hai". Stored in localStorage so it survives reload. */
export interface Card {
  id: string;
  draft: DraftEvent;
  rawText: string;
  engine: "rules" | "gemini";
  via: "mic" | "typed";
  /** Beneficiary chosen or matched. Undefined while ambiguous or unknown. */
  benId?: string;
  editing?: boolean;
  /** Reading field picked for a bare-number fix. */
  fixField?: "bp" | "hb" | "weightKg" | "visitNumber" | "visitDay";
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function cardsFromResult(res: Extract<ParseResult, { kind: "events" }>, rawText: string, via: "mic" | "typed"): Card[] {
  return res.events.map((draft) => ({
    id: uid(),
    draft,
    rawText,
    engine: res.engine,
    via,
    benId: draft.beneficiary.match === "exact" || draft.beneficiary.match === "fuzzy" ? draft.beneficiary.id : undefined,
  }));
}

export function toService(code: DraftEvent["service"]): Service | null {
  if (code === "UNKNOWN") return null;
  if (code === "FULL_IMMUNISATION") return "IMMUNISATION";
  return code;
}

export function categoryFor(code: DraftEvent["service"]): Beneficiary["category"] {
  if (code === "ANC") return "pregnant";
  if (code === "HBNC") return "mother_newborn";
  if (code === "HBYC" || code === "IMMUNISATION" || code === "FULL_IMMUNISATION") return "child";
  if (code.startsWith("TB") || code === "NIKSHAY_SEEDING") return "tb";
  return "pregnant";
}

export async function addBeneficiary(db: EkBaarDB, name: string, code: DraftEvent["service"], area: "rural" | "urban"): Promise<Beneficiary> {
  const clean = name.trim().replace(/\s+/g, " ");
  const ben: Beneficiary = {
    id: `u${uid()}`,
    name: clean.replace(/\b\w/g, (c) => c.toUpperCase()),
    nameDevanagari: "",
    husbandOrParent: "",
    hamlet: "",
    category: categoryFor(code),
    area,
  };
  await db.beneficiaries.put(ben);
  return ben;
}

export interface SaveOutcome {
  event: VisitEvent;
  addedLines: ClaimLine[];
  syncId: string;
  added: number;
}

/** Writes the confirmed visit, derives any newly earned claim lines (money comes only from lib/rules). */
export async function saveCard(db: EkBaarDB, card: Card, settings: Settings | undefined): Promise<SaveOutcome | null> {
  const d = card.draft;
  const service = toService(d.service);
  if (!service || !card.benId) return null;
  const event: VisitEvent = {
    id: `e${uid()}`,
    beneficiaryId: card.benId,
    service,
    visitNumber: d.visitNumber,
    visitDay: d.visitDay,
    childAgeMonths: d.childAgeMonths,
    vaccine: d.service === "FULL_IMMUNISATION" ? (d.vaccine ?? "full") : d.vaccine,
    readings: { ...d.readings },
    date: d.date,
    rawText: card.rawText,
    sourceQuotes: { ...d.sourceQuotes },
    engine: card.engine,
    lateEntry: d.flags.includes("LATE_ENTRY"),
    createdAt: Date.now(),
  };
  return saveEvent(db, event, settings);
}

/** Stores an event, derives the claim lines it earns and queues it for sync. Shared by Aaj and the Paisa screen. */
export async function saveEvent(db: EkBaarDB, event: VisitEvent, settings: Settings | undefined): Promise<SaveOutcome> {
  const [bens, events, stored] = await Promise.all([db.beneficiaries.toArray(), db.events.toArray(), db.claimLines.toArray()]);
  const month = monthOf(event.date);
  const storedLines = stored.filter((l) => l.month === month);
  const before = new Set(mergeClaimLines(storedLines, deriveClaimLines(events, bens, month, settings, storedLines)).map(lineKey));
  const after = mergeClaimLines(storedLines, deriveClaimLines([...events, event], bens, month, settings, storedLines));
  const addedLines = after.filter((l) => !before.has(lineKey(l)));
  const syncId = `s${uid()}`;
  await db.transaction("rw", db.events, db.claimLines, db.syncQueue, async () => {
    await db.events.put(event);
    if (addedLines.length) await db.claimLines.bulkPut(addedLines);
    await db.syncQueue.put({ id: syncId, type: "visit", payload: { eventId: event.id }, createdAt: Date.now() });
  });
  return { event, addedLines, syncId, added: addedLines.reduce((s, l) => s + l.amount, 0) };
}

export async function undoSave(db: EkBaarDB, out: SaveOutcome): Promise<void> {
  await db.transaction("rw", db.events, db.claimLines, db.syncQueue, async () => {
    await db.events.delete(out.event.id);
    await db.claimLines.bulkDelete(out.addedLines.map((l) => l.id));
    await db.syncQueue.delete(out.syncId);
  });
}
