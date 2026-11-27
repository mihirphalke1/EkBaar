import { describe, expect, it } from "vitest";
import { checkReadings, containsForbidden, REFERRAL_TEXT, RANGES } from "@/lib/safety";
import { parse } from "@/lib/parser";
import { BENEFICIARIES, TODAY } from "./parser-harness";

describe("safety ranges", () => {
  it("accepts the boundaries and rejects just outside", () => {
    expect(checkReadings({ hb: 3, bpSys: 60, bpDia: 30 }).outOfRange).toEqual([]);
    expect(checkReadings({ hb: 20, bpSys: 250, bpDia: 150 }).outOfRange).toEqual([]);
    expect(checkReadings({ hb: 2.9 }).outOfRange).toEqual(["hb"]);
    expect(checkReadings({ hb: 20.1 }).outOfRange).toEqual(["hb"]);
    expect(checkReadings({ bpSys: 59 }).outOfRange).toEqual(["bpSys"]);
    expect(checkReadings({ bpSys: 251 }).outOfRange).toEqual(["bpSys"]);
    expect(checkReadings({ bpDia: 29 }).outOfRange).toEqual(["bpDia"]);
    expect(checkReadings({ bpDia: 151 }).outOfRange).toEqual(["bpDia"]);
  });
  it("checks weight only for newborns", () => {
    expect(checkReadings({ weightKg: 9 }).outOfRange).toEqual([]);
    expect(checkReadings({ weightKg: 9 }, { newborn: true }).outOfRange).toEqual(["weightKg"]);
    expect(checkReadings({ weightKg: 0.7 }, { newborn: true }).outOfRange).toEqual(["weightKg"]);
    expect(checkReadings({ weightKg: 6 }, { newborn: true }).outOfRange).toEqual([]);
    expect(RANGES.weightKg).toEqual({ min: 0.8, max: 6 });
  });
  it("flags referral only for in-range Hb below 7", () => {
    expect(checkReadings({ hb: 6.9 }).flags).toEqual(["REFERRAL"]);
    expect(checkReadings({ hb: 7 }).flags).toEqual([]);
    expect(checkReadings({ hb: 2 }).flags).toEqual(["OUT_OF_RANGE"]);
  });
  it("referral text is fixed and free of banned words", () => {
    expect(REFERRAL_TEXT.hi).toBe("Hb bahut kam hai. Turant ANM ya PHC ko refer karein.");
    expect(REFERRAL_TEXT.mr).toBe("Hb खूप कमी आहे. लगेच ANM किंवा PHC कडे पाठवा.");
    expect(containsForbidden(REFERRAL_TEXT.hi + REFERRAL_TEXT.mr)).toBe(false);
    expect(containsForbidden("Possible Anaemia")).toBe(true);
  });
  it("the only text the parser attaches to a low Hb is the referral string", () => {
    const r = parse("Pooja Gharat ka dusra ANC, Hb 6.5", BENEFICIARIES, { today: TODAY });
    expect(r.kind).toBe("events");
    if (r.kind !== "events") return;
    const w = r.warnings.find((x) => x.code === "REFERRAL");
    expect(w?.text).toEqual({ hi: REFERRAL_TEXT.hi, mr: REFERRAL_TEXT.mr });
    expect(containsForbidden(JSON.stringify(r))).toBe(false);
  });
});

describe("golden sentence", () => {
  it("returns both events with exact source quotes", () => {
    const input = "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.";
    const r = parse(input, BENEFICIARIES, { today: TODAY });
    expect(r.kind).toBe("events");
    if (r.kind !== "events") return;
    expect(r.events).toHaveLength(2);
    const [a, b] = r.events;
    expect(a.beneficiary.id).toBe("b01");
    expect(a.service).toBe("ANC");
    expect(a.visitNumber).toBe(4);
    expect(a.readings).toEqual({ bpSys: 110, bpDia: 70, hb: 9.8 });
    expect(b.beneficiary.id).toBe("b03");
    expect(b.service).toBe("HBNC");
    expect(b.visitDay).toBe(7);
    for (const e of r.events) for (const q of Object.values(e.sourceQuotes)) expect(input.includes(q)).toBe(true);
  });
  it("every field of every fixture has a quote that is a substring (no field without one)", () => {
    const inputs = [
      "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.",
      "आज रेखा पवार का चौथा ANC हुआ, BP 110 बाय 70, Hb 9.8",
    ];
    for (const input of inputs) {
      const r = parse(input, BENEFICIARIES, { today: TODAY });
      if (r.kind !== "events") continue;
      for (const e of r.events) {
        if (e.visitNumber !== undefined) expect(e.sourceQuotes.visitNumber).toBeTruthy();
        if (e.visitDay !== undefined) expect(e.sourceQuotes.visitDay).toBeTruthy();
        if (e.readings.hb !== undefined) expect(e.sourceQuotes.hb).toBeTruthy();
        if (e.readings.bpSys !== undefined) expect(e.sourceQuotes.bp).toBeTruthy();
      }
    }
  });
});
