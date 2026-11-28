import fs from "node:fs";
import path from "node:path";
import { resolveOffset } from "@/lib/dates";
import { parse, type BeneficiaryLite, type DraftEvent, type ParseResult } from "@/lib/parser";

export const TODAY = "2026-11-27";
const root = path.resolve(import.meta.dirname, "../..");
export const BENEFICIARIES: BeneficiaryLite[] = JSON.parse(
  fs.readFileSync(path.join(root, "public/seed/beneficiaries.json"), "utf8"),
);

export interface Fixture {
  input: string;
  lang: string;
  core?: boolean;
  note?: string;
  expect: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export const FIXTURES: Fixture[] = JSON.parse(
  fs.readFileSync(path.join(root, "tests/fixtures/utterances.json"), "utf8"),
).fixtures;

export interface Outcome { total: number; ok: number; failures: string[] }

function eq(a: unknown, b: unknown) { return JSON.stringify(a) === JSON.stringify(b); }

export function checkQuotes(input: string, ev: DraftEvent): string[] {
  const bad: string[] = [];
  for (const [k, q] of Object.entries(ev.sourceQuotes)) if (!input.includes(q)) bad.push(`quote ${k}="${q}" not in input`);
  return bad;
}

export function checkFixture(fx: Fixture, got: ParseResult = parse(fx.input, BENEFICIARIES, { today: TODAY })): Outcome {
  const out: Outcome = { total: 0, ok: 0, failures: [] };
  const check = (name: string, pass: boolean, detail?: unknown) => {
    out.total++;
    if (pass) out.ok++;
    else out.failures.push(`${name}: got ${JSON.stringify(detail)}`);
  };
  const exp = fx.expect;
  check("kind", got.kind === exp.kind, got.kind);
  if (got.kind !== exp.kind) return out;
  if (exp.kind === "intent" && got.kind === "intent") check("intent", got.intent === exp.intent, got.intent);
  if (exp.kind === "confirm" && got.kind === "confirm") {
    check("value", got.value === exp.value, got.value);
    if (exp.correction) for (const [k, v] of Object.entries(exp.correction)) check(`correction.${k}`, (got.correction as Record<string, unknown> | undefined)?.[k] === v, got.correction);
  }
  if (exp.kind === "events" && got.kind === "events") {
    check("eventCount", got.events.length === exp.events.length, got.events.length);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    exp.events.forEach((e: Record<string, any>, i: number) => {
      const g = got.events[i];
      if (!g) { for (let n = 0; n < Object.keys(e).length; n++) check(`event${i}`, false, null); return; }
      for (const msg of checkQuotes(fx.input, g)) check(`event${i}.quote`, false, msg);
      if (e.beneficiaryId) check(`event${i}.beneficiary`, g.beneficiary.id === e.beneficiaryId, g.beneficiary);
      if (e.match) check(`event${i}.match`, g.beneficiary.match === e.match, g.beneficiary);
      if (e.candidates) check(`event${i}.candidates`, eq([...(g.beneficiary.candidates ?? [])].sort(), [...e.candidates].sort()), g.beneficiary);
      if (e.spoken) check(`event${i}.spoken`, g.beneficiary.spoken === e.spoken, g.beneficiary);
      if (e.service) check(`event${i}.service`, g.service === e.service, g.service);
      for (const k of ["visitNumber", "visitDay", "childAgeMonths", "vaccine"] as const) {
        if (e[k] !== undefined) check(`event${i}.${k}`, g[k] === e[k], g[k]);
      }
      if (e.readings) for (const [k, v] of Object.entries(e.readings)) check(`event${i}.${k}`, (g.readings as Record<string, unknown>)[k] === v, g.readings);
      if (e.date) check(`event${i}.date`, g.date === resolveOffset(e.date, TODAY), g.date);
      if (e.flags) for (const f of e.flags) check(`event${i}.flag.${f}`, g.flags.includes(f), g.flags);
      if (e.quotes) for (const [k, v] of Object.entries(e.quotes)) check(`event${i}.quote.${k}`, g.sourceQuotes[k] === v, g.sourceQuotes);
    });
  }
  return out;
}
