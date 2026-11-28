import { describe, expect, it } from "vitest";
import { numberWords, decimalWords, romanToDevanagari, spokenName, spokenReadBack, spokenSummary, spokenMonthTotal, spokenDue, spokenSaved } from "@/lib/speech-text";
import { REFERRAL_SPOKEN, REFERRAL_TEXT, containsForbidden } from "@/lib/safety";
import type { Beneficiary } from "@/lib/db";
import type { Card } from "@/lib/visits";
import seed from "@/public/seed/beneficiaries.json";

const ben = { id: "b01", name: "Rekha Pawar", nameDevanagari: "रेखा पवार" } as Beneficiary;
function card(over: Record<string, unknown>, readings: Record<string, number>): Card {
  return { id: "c", benId: "b01", draft: { beneficiary: { spoken: "Rekha" }, service: "ANC", visitNumber: 4, readings, date: "2026-11-28", sourceQuotes: {}, flags: [], ...over } } as unknown as Card;
}
const FORBID = /anaemia|anemia|diagnosis|treatment|एनीमिया|खून की कमी|रक्ताल्पता|निदान|इलाज|उपचार/;

describe("spoken text is Devanagari", () => {
  const c = card({}, { bpSys: 110, bpDia: 70, hb: 9.8 });
  it("golden hi", () => {
    const s = spokenReadBack(c, ben, "hi");
    expect(s).toBe("रेखा पवार का चौथा एएनसी। बीपी एक सौ दस बाय सत्तर, एचबी नौ पॉइंट आठ। सही है?");
    expect(s).not.toMatch(/[A-Za-z0-9]/);
  });
  it("golden mr", () => {
    const s = spokenReadBack(c, ben, "mr");
    expect(s).toBe("रेखा पवार यांची चौथी एएनसी तपासणी. बीपी एकशे दहा बाय सत्तर, एचबी नऊ पॉइंट आठ. बरोबर आहे का?");
    expect(s).not.toMatch(/[A-Za-z0-9]/);
  });
  it("every service type is Latin-free in hi and mr", () => {
    const cases: Record<string, unknown>[] = [
      { service: "HBNC", visitDay: 7, visitNumber: undefined }, { service: "HBYC", childAgeMonths: 6, visitNumber: undefined },
      { service: "IMMUNISATION" }, { service: "FULL_IMMUNISATION" }, { service: "JSY_DELIVERY" }, { service: "TB_SUPPORT" },
      { service: "TB_COMPLETION" }, { service: "NIKSHAY_SEEDING" }, { service: "PPIUCD" }, { service: "UNKNOWN" },
    ];
    for (const lang of ["hi", "mr"] as const)
      for (const over of cases) {
        const s = spokenReadBack(card(over, over.service === "HBNC" ? { weightKg: 2.5 } : {}), ben, lang);
        expect(s, `${lang} ${over.service}`).not.toMatch(/[A-Za-z0-9]/);
        expect(s).not.toMatch(FORBID);
      }
  });
  it("weight, unknown name falls back to rule transliteration", () => {
    const s = spokenReadBack(card({ service: "HBNC", visitDay: 3, beneficiary: { spoken: "Sunita" } }, { weightKg: 2.5 }), undefined, "hi");
    expect(s).toContain("वज़न दो पॉइंट पाँच किलो");
    expect(s).toContain("सुनीता");
    expect(s).not.toMatch(/[A-Za-z0-9]/);
  });
  it("Hb below 7 speaks only the fixed Devanagari referral", () => {
    for (const lang of ["hi", "mr"] as const) {
      const s = spokenReadBack(card({}, { hb: 6.5 }), ben, lang);
      expect(s).toContain(REFERRAL_SPOKEN[lang]);
      expect(s).not.toMatch(/[A-Za-z0-9]/);
      expect(s).not.toMatch(FORBID);
      expect(containsForbidden(REFERRAL_SPOKEN[lang])).toBe(false);
    }
    expect(REFERRAL_TEXT.hi).toContain("refer");
  });
  it("HBNC speaks the mother then the ordinal day", () => {
    const meena = { id: "b03", name: "Meena Bhoir", nameDevanagari: "मीना भोईर" } as Beneficiary;
    const c2 = card({ service: "HBNC", visitDay: 7, visitNumber: undefined }, {});
    expect(spokenReadBack(c2, meena, "hi")).toBe("मीना भोईर के बच्चे का सातवें दिन का विज़िट। सही है?");
    expect(spokenReadBack(c2, meena, "mr")).toBe("मीना भोईर यांच्या बाळाची सातव्या दिवसाची भेट. बरोबर आहे का?");
  });
  it("out of range asks to re-check, no card question", () => {
    const s = spokenReadBack(card({}, { hb: 25 }), ben, "hi");
    expect(s).toContain("दोबारा चेक");
    expect(s).not.toContain("सही है?");
  });
  it("English mode is English", () => {
    expect(spokenReadBack(card({}, { bpSys: 110, bpDia: 70, hb: 9.8 }), ben, "en")).toContain("Rekha Pawar") ;
    expect(spokenReadBack(card({}, { bpSys: 110, bpDia: 70, hb: 9.8 }), ben, "en")).toContain("BP one hundred ten over seventy, Hb nine point eight.");
  });
});

describe("numbers", () => {
  it("hi", () => {
    expect(numberWords(2300, "hi")).toBe("दो हज़ार तीन सौ");
    expect(numberWords(1450, "hi")).toBe("एक हज़ार चार सौ पचास");
    expect(numberWords(850, "hi")).toBe("आठ सौ पचास");
    expect(numberWords(0, "hi")).toBe("शून्य");
    expect(decimalWords(9.8, "hi")).toBe("नौ पॉइंट आठ");
  });
  it("mr", () => {
    expect(numberWords(2300, "mr")).toBe("दोन हजार तीनशे");
    expect(numberWords(110, "mr")).toBe("एकशे दहा");
    expect(numberWords(99, "mr")).toBe("नव्व्याण्णव");
  });
});

describe("summary and other lines", () => {
  const sum = { total: 2300, approved: 850, pending: 1450, missingProofCount: 2 };
  it("hi", () => {
    const s = spokenSummary(sum, "hi");
    expect(s).toBe("इस महीने दो हज़ार तीन सौ रुपये बने। आठ सौ पचास मंज़ूर हुए, एक हज़ार चार सौ पचास बाकी। दो प्रमाण बाकी हैं।");
    expect(s).not.toMatch(/[A-Za-z0-9]/);
  });
  it("mr", () => {
    const s = spokenSummary(sum, "mr");
    expect(s).toContain("दोन हजार तीनशे रुपये");
    expect(s).not.toMatch(/[A-Za-z0-9]/);
  });
  it("others are Devanagari", () => {
    for (const lang of ["hi", "mr"] as const)
      for (const s of [spokenMonthTotal(2300, lang), spokenDue(lang), spokenSaved(250, lang), spokenSaved(0, lang)]) expect(s).not.toMatch(/[A-Za-z0-9]/);
  });
});

describe("names", () => {
  it("covers every seed name without Latin letters", () => {
    for (const b of seed as { name: string }[]) expect(spokenName(b.name), b.name).not.toMatch(/[A-Za-z]/);
  });
  it("dictionary matches the seed Devanagari", () => {
    for (const b of seed as { name: string; nameDevanagari: string }[]) {
      if (b.name.startsWith("Baby")) continue;
      expect(spokenName(b.name), b.name).toBe(b.nameDevanagari);
    }
  });
  it("rule fallback for unknown names", () => {
    expect(romanToDevanagari("Kavita")).toBe("कविता");
    expect(romanToDevanagari("Sunita")).toBe("सुनिता");
    expect(spokenName("Anjali Shinde")).not.toMatch(/[A-Za-z]/);
  });
});
