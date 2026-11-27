import Dexie, { type EntityTable } from "dexie";

export type Category = "pregnant" | "mother_newborn" | "child" | "tb";
export type Service =
  | "ANC" | "HBNC" | "HBYC" | "IMMUNISATION" | "JSY_DELIVERY"
  | "TB_SUPPORT" | "TB_COMPLETION" | "NIKSHAY_SEEDING" | "PPIUCD";

export interface Beneficiary {
  id: string;
  name: string;
  nameDevanagari: string;
  husbandOrParent: string;
  hamlet: string;
  category: Category;
  area: "rural" | "urban";
  lmp?: string; // ISO date
  edd?: string;
  ancDates?: string[];
  deliveryDate?: string;
  deliveryPlace?: "institutional" | "home";
  childName?: string;
  childDob?: string;
  mcpCardNo?: string; // demo string only
  tbStartDate?: string;
  tbExpectedEndDate?: string;
  nikshayNotifiedDate?: string;
  notes?: string;
}

export interface Readings {
  bpSys?: number;
  bpDia?: number;
  hb?: number;
  weightKg?: number;
}

export interface VisitEvent {
  id: string;
  beneficiaryId: string;
  service: Service;
  visitNumber?: number;
  visitDay?: number;
  childAgeMonths?: number;
  vaccine?: string;
  readings: Readings;
  date: string; // ISO date
  rawText: string;
  sourceQuotes: Record<string, string>;
  engine: "rules" | "gemini" | "seed";
  lateEntry: boolean;
  createdAt: number;
}

export interface ClaimLine {
  id: string;
  itemCode: string;
  beneficiaryId: string;
  month: string; // YYYY-MM
  amount: number;
  triggerEventIds: string[];
  proofRequired: string[];
  status: "ready" | "submitted" | "approved" | "query";
  anmRemark?: string;
  updatedAt: number;
}

export interface Proof {
  id: string;
  claimLineId: string;
  kind: string;
  blob?: Blob;
  takenAt: number;
}

export interface SyncItem {
  id: string;
  type: string;
  payload: unknown;
  createdAt: number;
  syncedAt?: number;
}

export interface Settings {
  id: "main";
  language: "hi" | "mr";
  role: "asha" | "anm";
  area: "rural" | "urban";
  ashaName: string;
  anmName: string;
  ashaFacilitator?: string;
  village: string;
  block: string;
  district: string;
  subCentre?: string;
  phc?: string;
  demoToday?: string; // YYYY-MM-DD pin for recording the demo
  seededAt?: number;
}

export class EkBaarDB extends Dexie {
  beneficiaries!: EntityTable<Beneficiary, "id">;
  events!: EntityTable<VisitEvent, "id">;
  claimLines!: EntityTable<ClaimLine, "id">;
  proofs!: EntityTable<Proof, "id">;
  syncQueue!: EntityTable<SyncItem, "id">;
  settings!: EntityTable<Settings, "id">;

  constructor(name = "ekbaar") {
    super(name);
    this.version(1).stores({
      beneficiaries: "id, name, hamlet, category",
      events: "id, beneficiaryId, service, date, createdAt",
      claimLines: "id, beneficiaryId, month, itemCode, status",
      proofs: "id, claimLineId",
      syncQueue: "id, type, syncedAt",
      settings: "id",
    });
  }
}

let instance: EkBaarDB | null = null;
/** Lazy singleton so importing this file on the server never touches IndexedDB. */
export function getDb(): EkBaarDB {
  if (!instance) instance = new EkBaarDB();
  return instance;
}
