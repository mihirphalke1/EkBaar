import { describe, expect, it, vi } from "vitest";
import { extract } from "@/lib/extract";
import { AiResponseSchema, aiToDrafts, mergeAi } from "@/lib/parser/gemini";
import { parse, sanitizeEvent } from "@/lib/parser";
import { BENEFICIARIES, TODAY } from "./parser-harness";

const GOLDEN = "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.";

describe("client extract()", () => {
  it("falls back to the local parser when the request fails", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("offline")) as unknown as typeof fetch;
    const r = await extract(GOLDEN, BENEFICIARIES, { today: TODAY, fetchImpl });
    expect(r.kind === "events" && r.engine === "rules" && r.events.length).toBe(2);
  });
  it("falls back after the timeout", async () => {
    const fetchImpl = ((_u: string, init: RequestInit) =>
      new Promise((_res, rej) => init.signal?.addEventListener("abort", () => rej(new Error("aborted"))))) as unknown as typeof fetch;
    const t0 = Date.now();
    const r = await extract(GOLDEN, BENEFICIARIES, { today: TODAY, fetchImpl, timeoutMs: 80 });
    expect(Date.now() - t0).toBeLessThan(2000);
    expect(r.kind).toBe("events");
  });
  it("uses the server answer when it is valid", async () => {
    const body = { kind: "intent", intent: "BUILD_CLAIM", engine: "rules" };
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => body }) as unknown as typeof fetch;
    expect(await extract("x", BENEFICIARIES, { fetchImpl })).toEqual(body);
  });
  it("falls back on an invalid server answer", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ nonsense: 1 }) }) as unknown as typeof fetch;
    const r = await extract(GOLDEN, BENEFICIARIES, { today: TODAY, fetchImpl });
    expect(r.kind).toBe("events");
  });
});

describe("AI merge (no network)", () => {
  const text = "Rekha Pawar ka chautha ANC hua, Hb 9.8";
  it("drops AI fields whose quote is not in the utterance", () => {
    const ai = AiResponseSchema.parse({
      events: [{ spoken_name: "Rekha Pawar", service: "ANC", visitNumber: 4, hb: 12, bpSys: 140, bpDia: 90,
        source_quotes: { beneficiary: "Rekha Pawar", service: "ANC", visitNumber: "chautha ANC", hb: "Hb 12", bp: "BP 140 by 90" } }],
    });
    const [d] = aiToDrafts(ai, text, BENEFICIARIES, TODAY);
    expect(d.visitNumber).toBe(4);
    expect(d.readings.hb).toBeUndefined();
    expect(d.readings.bpSys).toBeUndefined();
    expect(d.beneficiary.id).toBe("b01");
  });
  it("never overrides rules values and reports engine gemini", () => {
    const rules = parse(text, BENEFICIARIES, { today: TODAY });
    const ai = AiResponseSchema.parse({
      events: [{ spoken_name: "Rekha Pawar", service: "ANC", hb: 8, source_quotes: { beneficiary: "Rekha Pawar", service: "ANC", hb: "Hb 9.8" } }],
    });
    const merged = mergeAi(rules, aiToDrafts(ai, text, BENEFICIARIES, TODAY), text);
    expect(merged.kind).toBe("events");
    if (merged.kind !== "events") return;
    expect(merged.engine).toBe("gemini");
    expect(merged.events[0].readings.hb).toBe(9.8);
  });
  it("fills what the rules missed, with a valid quote", () => {
    const t = "Rekha Pawar ka visit hua";
    const rules = parse(t, BENEFICIARIES, { today: TODAY });
    const ai = AiResponseSchema.parse({ events: [{ spoken_name: "Rekha Pawar", service: "ANC", source_quotes: { beneficiary: "Rekha Pawar", service: "visit" } }] });
    const merged = mergeAi(rules, aiToDrafts(ai, t, BENEFICIARIES, TODAY), t);
    if (merged.kind !== "events") throw new Error("expected events");
    expect(merged.events[0].service).toBe("ANC");
    expect(merged.events[0].sourceQuotes.service).toBe("visit");
  });
  it("sanitizeEvent removes a field with a missing quote", () => {
    const rules = parse(text, BENEFICIARIES, { today: TODAY });
    if (rules.kind !== "events") throw new Error("expected events");
    const bad = { ...rules.events[0], sourceQuotes: { ...rules.events[0].sourceQuotes } };
    delete bad.sourceQuotes.hb;
    expect(sanitizeEvent(bad, text).readings.hb).toBeUndefined();
  });
});
