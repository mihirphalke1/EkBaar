/**
 * Spoken text for the voice. Indic TTS voices read Latin letters with English sounds, so every
 * hi / mr sentence here is pure Devanagari, with numbers spelled as words ("दो हज़ार तीन सौ").
 * On-screen text stays separate (lib/card-utils, lib/i18n). English mode speaks plain English.
 * Referral uses only the fixed string from lib/safety.ts. No other medical words.
 */
import type { Beneficiary } from "@/lib/db";
import type { Card } from "@/lib/visits";
import { checkReadings, REFERRAL_SPOKEN } from "@/lib/safety";

export type SpokenLang = "hi" | "mr" | "en";

const HI = "शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पंचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे".split(" ");
const MR = "शून्य एक दोन तीन चार पाच सहा सात आठ नऊ दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस वीस एकवीस बावीस तेवीस चोवीस पंचवीस सव्वीस सत्तावीस अठ्ठावीस एकोणतीस तीस एकतीस बत्तीस तेहतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस चाळीस एक्केचाळीस बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास पन्नास एक्कावन्न बावन्न त्रेपन्न चोपन्न पंचावन्न छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ साठ एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट अडुसष्ट एकोणसत्तर सत्तर एक्काहत्तर बाहत्तर त्र्याहत्तर चौऱ्याहत्तर पंच्याहत्तर शहात्तर सत्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी ऐंशी एक्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी पंच्याऐंशी शहाऐंशी सत्त्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद नव्वद एक्क्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंच्याण्णव शहाण्णव सत्त्याण्णव अठ्ठ्याण्णव नव्व्याण्णव".split(" ");
const EN_SMALL = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const EN_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

function enWords(n: number): string {
  if (n < 20) return EN_SMALL[n];
  if (n < 100) return EN_TENS[Math.floor(n / 10)] + (n % 10 ? " " + EN_SMALL[n % 10] : "");
  if (n < 1000) return EN_SMALL[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + enWords(n % 100) : "");
  if (n < 100000) return enWords(Math.floor(n / 1000)) + " thousand" + (n % 1000 ? " " + enWords(n % 1000) : "");
  return enWords(Math.floor(n / 100000)) + " lakh" + (n % 100000 ? " " + enWords(n % 100000) : "");
}

/** Whole number as spoken words. Hindi "दो हज़ार तीन सौ", Marathi "दोन हजार तीनशे". */
export function numberWords(n: number, lang: SpokenLang): string {
  n = Math.max(0, Math.round(n));
  if (lang === "en") return enWords(n);
  const t = lang === "hi" ? HI : MR;
  const hundred = (h: number) => (lang === "hi" ? `${t[h]} सौ` : `${t[h]}शे`);
  const below1000 = (x: number): string => {
    const h = Math.floor(x / 100), r = x % 100;
    if (!h) return t[r];
    return r ? `${hundred(h)} ${t[r]}` : hundred(h);
  };
  const parts: string[] = [];
  const lakh = Math.floor(n / 100000);
  const thou = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  if (lakh) parts.push(`${t[lakh] ?? below1000(lakh)} लाख`);
  if (thou) parts.push(`${t[thou]} ${lang === "hi" ? "हज़ार" : "हजार"}`);
  if (rest || !parts.length) parts.push(below1000(rest));
  return parts.join(" ");
}

/** 9.8 -> "नौ पॉइंट आठ" (hi), "नऊ पॉइंट आठ" (mr), "nine point eight" (en). ASHAs say "point", not the textbook दशमलव. */
export function decimalWords(v: number, lang: SpokenLang): string {
  const [i, f] = String(v).split(".");
  const whole = numberWords(Number(i), lang);
  if (!f) return whole;
  const digits = [...f].map((d) => numberWords(Number(d), lang)).join(" ");
  return `${whole} ${lang === "en" ? "point" : "पॉइंट"} ${digits}`;
}

// ---- names ------------------------------------------------------------------------

const NAME_WORDS: Record<string, string> = {
  rekha: "रेखा", pawar: "पवार", jadhav: "जाधव", meena: "मीना", bhoir: "भोईर", kavita: "कविता", dhodi: "धोडी",
  aarav: "आरव", siddhi: "सिद्धी", valvi: "वळवी", ravi: "रवी", wagh: "वाघ", pooja: "पूजा", gharat: "घरत",
  savita: "सविता", thakare: "ठाकरे", ishaan: "इशान", anita: "अनिता", sunanda: "सुनंदा", geeta: "गीता",
  lalita: "ललिता", mangal: "मंगल", patil: "पाटील", sharda: "शारदा", kalpana: "कल्पना", kadu: "कडू",
  vandana: "वंदना", raut: "राऊत", sushma: "सुषमा", mhatre: "म्हात्रे", jayashri: "जयश्री", nanda: "नंदा",
  more: "मोरे", usha: "उषा", pramila: "प्रमिला", seema: "सीमा", shalini: "शालिनी", rohini: "रोहिणी",
  archana: "अर्चना", manisha: "मनीषा", baby: "बाळ", varsha: "वर्षा", sangeeta: "संगीता", priya: "प्रिया",
  reshma: "रेश्मा", dipali: "दीपाली", yogita: "योगिता", komal: "कोमल", dinesh: "दिनेश", sachin: "सचिन",
  prakash: "प्रकाश", ramesh: "रमेश", bhaskar: "भास्कर", ganesh: "गणेश", santosh: "संतोष", sunita: "सुनीता",
};

const CONS: [string, string][] = [
  ["chh", "छ"], ["shh", "ष"], ["ksh", "क्ष"], ["gya", "ज्ञ"], ["kh", "ख"], ["gh", "घ"], ["ch", "च"], ["jh", "झ"],
  ["th", "थ"], ["dh", "ध"], ["ph", "फ"], ["bh", "भ"], ["sh", "श"], ["k", "क"], ["g", "ग"], ["c", "क"], ["j", "ज"],
  ["t", "त"], ["d", "द"], ["n", "न"], ["p", "प"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"],
  ["v", "व"], ["w", "व"], ["s", "स"], ["h", "ह"], ["f", "फ"], ["z", "ज"], ["q", "क"], ["x", "क्स"],
];
const VOW: [string, string, string][] = [ // roman, independent, matra
  ["aa", "आ", "ा"], ["ai", "ऐ", "ै"], ["au", "औ", "ौ"], ["ee", "ई", "ी"], ["oo", "ऊ", "ू"],
  ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"], ["e", "ए", "े"], ["o", "ओ", "ो"],
];

/** Simple Roman to Devanagari for names missing from the dictionary. Good enough for common Indian names. */
export function romanToDevanagari(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  let out = "";
  let i = 0;
  let afterCons = false;
  while (i < w.length) {
    const vow = VOW.find(([r]) => w.startsWith(r, i));
    if (vow) {
      const last = i + vow[0].length >= w.length;
      if (afterCons) {
        // a mid-word is the inherent vowel; word-final "a" is long, like Rekha -> रेखा
        out += vow[0] === "a" && last ? "ा" : vow[2];
      } else out += vow[1];
      i += vow[0].length;
      afterCons = false;
      continue;
    }
    const c = CONS.find(([r]) => w.startsWith(r, i));
    if (!c) { i++; continue; }
    if (afterCons) out += "्"; // consonant cluster
    out += c[1];
    i += c[0].length;
    afterCons = true;
  }
  return out;
}

/** Devanagari name for speaking. Stored Devanagari wins, then the dictionary, then the rule fallback. */
export function spokenName(name: string, devanagari?: string): string {
  if (devanagari) return devanagari;
  if (!/[A-Za-z]/.test(name)) return name;
  return name
    .split(/\s+/)
    .map((w) => NAME_WORDS[w.toLowerCase()] ?? (/[A-Za-z]/.test(w) ? romanToDevanagari(w) : w))
    .join(" ");
}

// ---- read-back --------------------------------------------------------------------

const SVC = {
  hi: { ANC: "एएनसी जाँच नंबर {n}", ANC0: "एएनसी जाँच", HBNC: "नवजात भेट, दिन {n}", HBNC0: "नवजात भेट", HBYC: "बाल भेट, {n} महीने", HBYC0: "बाल भेट",
    IMMUNISATION: "टीका", FULL_IMMUNISATION: "पूरा टीका", JSY_DELIVERY: "डिलीवरी", TB_SUPPORT: "टीबी की दवा", TB_COMPLETION: "टीबी का कोर्स पूरा",
    NIKSHAY_SEEDING: "निक्षय", PPIUCD: "पीपीआईयूसीडी", UNKNOWN: "सेवा" },
  mr: { ANC: "एएनसी तपासणी क्रमांक {n}", ANC0: "एएनसी तपासणी", HBNC: "नवजात भेट, दिवस {n}", HBNC0: "नवजात भेट", HBYC: "बाल भेट, {n} महिने", HBYC0: "बाल भेट",
    IMMUNISATION: "लसीकरण", FULL_IMMUNISATION: "पूर्ण लसीकरण", JSY_DELIVERY: "प्रसूती", TB_SUPPORT: "टीबी औषध", TB_COMPLETION: "टीबी कोर्स पूर्ण",
    NIKSHAY_SEEDING: "निक्षय", PPIUCD: "पीपीआययूसीडी", UNKNOWN: "सेवा" },
  en: { ANC: "ANC visit {n}", ANC0: "ANC visit", HBNC: "newborn visit, day {n}", HBNC0: "newborn visit", HBYC: "child visit, {n} months", HBYC0: "child visit",
    IMMUNISATION: "vaccination", FULL_IMMUNISATION: "full vaccination", JSY_DELIVERY: "delivery", TB_SUPPORT: "TB medicine", TB_COMPLETION: "TB course complete",
    NIKSHAY_SEEDING: "Nikshay", PPIUCD: "PPIUCD", UNKNOWN: "visit" },
} as const;

const WORD = {
  hi: { bp: "बीपी", by: "बाय", hb: "एचबी", wt: "वज़न", kg: "किलो", ask: "सही है?" },
  mr: { bp: "बीपी", by: "बाय", hb: "एचबी", wt: "वजन", kg: "किलो", ask: "बरोबर आहे का?" },
  en: { bp: "BP", by: "over", hb: "Hb", wt: "weight", kg: "kilos", ask: "Is this right?" },
} as const;

const ORD = {
  hi: { m: "पहला दूसरा तीसरा चौथा पाँचवाँ छठा सातवाँ आठवाँ नौवाँ दसवाँ".split(" "), o: "पहले दूसरे तीसरे चौथे पाँचवें छठे सातवें आठवें नौवें दसवें".split(" "), m2: "वाँ", o2: "वें" },
  mrF: { m: "पहिली दुसरी तिसरी चौथी पाचवी सहावी सातवी आठवी नववी दहावी".split(" "), o: [] as string[], m2: "वी", o2: "व्या" },
  mr: { m: "पहिला दुसरा तिसरा चौथा पाचवा सहावा सातवा आठवा नववा दहावा".split(" "), o: "पहिल्या दुसऱ्या तिसऱ्या चौथ्या पाचव्या सहाव्या सातव्या आठव्या नवव्या दहाव्या".split(" "), m2: "वा", o2: "व्या" },
} as const;

/** Natural ordinal: चौथा / सातवें (hi), चौथा / सातव्या (mr). Beyond ten: number word plus the ordinal ending. */
export function ordinalWords(n: number, lang: "hi" | "mr", oblique = false, feminine = false): string {
  const o = feminine && lang === "mr" && !oblique ? ORD.mrF : ORD[lang];
  const list = oblique ? o.o : o.m;
  return list[n - 1] ?? `${numberWords(n, lang)}${oblique ? o.o2 : o.m2}`;
}

/** Who and what: name first, then the service with its visit number. */
function whoWhat(card: Card, who: string, lang: SpokenLang): string {
  const d = card.draft;
  const m = SVC[lang] as Record<string, string>;
  const n = (x: number) => numberWords(x, lang);
  const named = who ? `${who}, ` : "";
  if (lang === "en") {
    const what = d.service === "ANC" ? (d.visitNumber ? m.ANC.replace("{n}", n(d.visitNumber)) : m.ANC0)
      : d.service === "HBNC" ? (d.visitDay ? m.HBNC.replace("{n}", n(d.visitDay)) : m.HBNC0)
      : d.service === "HBYC" ? (d.childAgeMonths ? m.HBYC.replace("{n}", n(d.childAgeMonths)) : m.HBYC0)
      : m[d.service] ?? m.UNKNOWN;
    return `${named}${what}`;
  }
  const hi = lang === "hi";
  const baby = who.startsWith("बाळ");
  switch (d.service) {
    case "ANC": {
      // "रेखा पवार का चौथा एएनसी" / "रेखा पवार यांची चौथी एएनसी तपासणी": how she would say it.
      const nth = d.visitNumber ? ordinalWords(d.visitNumber, lang, false, !hi) + " " : "";
      if (!who) return `${nth}${hi ? "एएनसी" : "एएनसी तपासणी"}`;
      return hi ? `${who} का ${nth}एएनसी` : `${who} यांची ${nth}एएनसी तपासणी`;
    }
    case "HBNC": {
      const day = d.visitDay ? ordinalWords(d.visitDay, lang, true) + " " : "";
      if (hi) return `${who ? who + (baby ? ", " : " के बच्चे का ") : ""}${day}दिन का विज़िट`;
      return `${who ? who + (baby ? ", " : " यांच्या बाळाची ") : ""}${day}दिवसाची भेट`;
    }
    case "HBYC": {
      const mo = d.childAgeMonths ? numberWords(d.childAgeMonths, lang) + " " : "";
      return `${named}${mo}${hi ? "महीने का विज़िट" : "महिन्यांची भेट"}`;
    }
    default: return `${named}${m[d.service] ?? m.UNKNOWN}`;
  }
}

const RECHECK = {
  hi: "यह वैल्यू सही नहीं लग रही। दोबारा चेक करके बोलिए।",
  mr: "ही किंमत बरोबर वाटत नाही. पुन्हा तपासून सांगा.",
  en: "This value does not look right. Please check again and say it.",
} as const;

/** What the voice says for a confirm card: who, what and visit, then the readings, then the question. */
export function spokenReadBack(card: Card, ben: Beneficiary | undefined, lang: SpokenLang): string {
  const w = WORD[lang];
  const r = card.draft.readings;
  const stop = lang === "hi" ? "। " : ". ";
  const parts: string[] = [];
  if (r.bpSys !== undefined && r.bpDia !== undefined) parts.push(`${w.bp} ${numberWords(r.bpSys, lang)} ${w.by} ${numberWords(r.bpDia, lang)}`);
  if (r.hb !== undefined) parts.push(`${w.hb} ${decimalWords(r.hb, lang)}`);
  if (r.weightKg !== undefined) parts.push(`${w.wt} ${decimalWords(r.weightKg, lang)} ${w.kg}`);
  const who = lang === "en" ? (ben?.name ?? card.draft.beneficiary.spoken ?? "")
    : ben ? spokenName(ben.name, ben.nameDevanagari) : spokenName(card.draft.beneficiary.spoken || "");
  const head = `${whoWhat(card, who, lang)}${stop}`;
  const lead = parts.length ? parts.join(", ") + stop : "";
  const s = checkReadings(r, { newborn: card.draft.service === "HBNC" });
  if (s.outOfRange.length) return `${head}${lead}${RECHECK[lang]}`;
  const tail = s.referral ? `${REFERRAL_SPOKEN[lang]} ` : "";
  return `${head}${lead}${tail}${w.ask}`;
}

// ---- other spoken lines -----------------------------------------------------------

const RUPEES = { hi: "रुपये", mr: "रुपये", en: "rupees" } as const;
const money = (n: number, lang: SpokenLang) => `${numberWords(n, lang)} ${RUPEES[lang]}`;

/** RULEBOOK summary: "इस महीने दो हज़ार तीन सौ रुपये बने। आठ सौ पचास मंज़ूर हुए, ..." */
export function spokenSummary(s: { total: number; approved: number; pending: number; missingProofCount: number }, lang: SpokenLang): string {
  const n = numberWords(s.missingProofCount, lang);
  if (lang === "mr") return `या महिन्यात ${money(s.total, lang)} झाले. ${numberWords(s.approved, lang)} मंजूर झाले, ${numberWords(s.pending, lang)} बाकी. ${n} पुरावे बाकी आहेत.`;
  if (lang === "en") return `This month ${money(s.total, lang)} earned. ${numberWords(s.approved, lang)} approved, ${numberWords(s.pending, lang)} pending. ${n} proofs missing.`;
  return `इस महीने ${money(s.total, lang)} बने। ${numberWords(s.approved, lang)} मंज़ूर हुए, ${numberWords(s.pending, lang)} बाकी। ${n} प्रमाण बाकी हैं।`;
}

export function spokenMonthTotal(total: number, lang: SpokenLang): string {
  if (lang === "mr") return `या महिन्याचे एकूण ${money(total, lang)} आहेत.`;
  if (lang === "en") return `This month's total is ${money(total, lang)}.`;
  return `इस महीने का कुल ${money(total, lang)} है।`;
}

export function spokenDue(lang: SpokenLang): string {
  return lang === "mr" ? "आजची कामे खाली आहेत." : lang === "en" ? "Today's tasks are below." : "आज के काम नीचे हैं।";
}

export function spokenSaved(added: number, lang: SpokenLang): string {
  if (lang === "mr") return added > 0 ? `सेव्ह झाले. ${money(added, lang)} जमा झाले.` : "सेव्ह झाले.";
  if (lang === "en") return added > 0 ? `Saved. ${money(added, lang)} added.` : "Saved.";
  return added > 0 ? `सेव हो गया। ${money(added, lang)} जुड़ गए।` : "सेव हो गया।";
}
