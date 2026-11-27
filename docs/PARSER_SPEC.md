# Parser spec (lib/parser) and fixtures

Input: free text from the Bolo box (typed by the Wispr Flow app, the browser Web Speech mic, or the keyboard). Roman Hindi, Devanagari Hindi, Marathi, or a mix, with English medical words and digits or number words. Output:

```ts
type ParseResult =
  | { kind: "events"; events: DraftEvent[]; warnings: Warning[]; engine: "rules" | "gemini" }
  | { kind: "intent"; intent: "DUE_TODAY" | "MONTH_TOTAL" | "BUILD_CLAIM"; engine: "rules" }
  | { kind: "confirm"; value: "yes" | "no"; correction?: Partial<Readings & { visitNumber: number; visitDay: number }> }
  | { kind: "empty" };

type DraftEvent = {
  beneficiary: { match: "exact" | "fuzzy" | "ambiguous" | "unknown"; id?: string; candidates?: string[]; spoken: string };
  service: "ANC" | "HBNC" | "HBYC" | "IMMUNISATION" | "FULL_IMMUNISATION" | "JSY_DELIVERY" | "TB_SUPPORT" | "TB_COMPLETION" | "NIKSHAY_SEEDING" | "PPIUCD" | "UNKNOWN";
  visitNumber?: number; visitDay?: number; childAgeMonths?: number; vaccine?: string;
  readings: { bpSys?: number; bpDia?: number; hb?: number; weightKg?: number };
  date: string;            // ISO; "aaj" = today, "kal" = yesterday, "parso" = 2 days ago, explicit "20 tarikh" = that day this month
  sourceQuotes: Record<string, string>; // EXACT substrings of the original input
  flags: ("OUT_OF_RANGE" | "REFERRAL" | "LOW_CONFIDENCE" | "LATE_ENTRY")[];
};
```

## Pipeline
1. **Normalise** (keep original for quotes; track index mapping so quotes are exact substrings of the original):
   - Devanagari digits ०१२३४५६७८९ to 0-9.
   - Lowercase Roman text. Collapse spaces. Treat `. , ; ।` and the words `aur`, `ani`, `आणि`, `और`, `phir`, `nantar` as event separators only when followed by a new name or service.
   - BP separators: `by`, `bai`, `बाय`, `/`, `over`, `upar ... niche` all become `/`.
   - Light Devanagari-to-Roman skeleton for keyword and name matching (रेखा -> rekha, पवार -> pawar). A small mapping table is enough; no external library needed.
2. **Numbers**: full Hindi and Marathi cardinal tables 0 to 100 in Roman and Devanagari (ship explicit tables; Hindi 1-99 are irregular). Hundreds: `sau`, `shambhar`, `सौ`, `शंभर` ("ek sau das" = 110, "ekshe dahā" Marathi = 110). Decimal markers: `point`, `poinT`, `dashamlav`, `दशांश`, `.`. Fractions: `sadhe` (+0.5), `savva` (+0.25), `paune` (-0.25), `dedh` = 1.5, `dhai`/`adich` = 2.5. Flow often outputs digits already ("9.8", "110/70"); handle both.
3. **Ordinals**: pehla/pahla/pahila/पहला/पहिला = 1; dusra/doosra/dusara = 2; teesra/tisra/tisara = 3; chautha/chotha/chauthi/चौथा/चौथी/चौथे = 4; paanchva/pachva = 5; chhatha/sahava = 6; saatva/satva/saatve = 7. "chautha ANC" -> visitNumber 4. "saatve din", "7ve din", "satvya divashi", "day 7" -> visitDay 7. "nau mahine", "9 mahine ka", "navvya mahinyat" -> childAgeMonths 9.
4. **Services** (keyword sets, Roman + Devanagari):
   - ANC: anc, "janch", "jaanch", "garbhvati", "tapasni", "तपासणी", "जांच".
   - HBNC: "bachche ka ... din ka visit", "navjat", "naye bachche", "नवजात", "baal", "din ka visit" when beneficiary is mother_newborn.
   - HBYC: "mahine ka visit", "hbyc", with childAgeMonths in {3,6,9,12,15}.
   - IMMUNISATION: "teeka", "tika", "lasikaran", "लसीकरण", vaccine names (BCG, OPV, Penta, Pentavalent, MR, Rota, PCV, DPT booster).
   - FULL_IMMUNISATION: "sab teeke poore", "full immunisation", "sampoorn teekakaran", "सर्व लसी पूर्ण".
   - JSY_DELIVERY: "delivery", "prasuti", "प्रसूती", "hospital mein delivery", "davakhanyat".
   - TB_SUPPORT: "tb", "dawai di", "goli di".
   - TB_COMPLETION: "tb ... course poora", "dawai poori", "tb complete", "upchar poorn".
   - NIKSHAY_SEEDING: "nikshay", "bank jod", "bank seeding".
   - PPIUCD: "ppiucd", "copper t", "copper-t".
5. **Readings**: `hb|एचबी|hemoglobin|haemoglobin` + number; `bp|बीपी` + number/number; `wajan|vajan|weight|वजन` + number + optional `kilo|kg`.
6. **Names**: candidate names = tokens before "ka/ki/ke/cha/chi/che/la/ला/का/की/के/चा/ची/चे" or the start of a clause. "Meena ke bachche" -> beneficiary Meena Bhoir, service on her newborn. Match against beneficiaries by Roman skeleton (drop vowels after first letter, map v/w, sh/s, aa/a, ee/i, oo/u) with Jaro-Winkler; also match husband name ("Ganesh ki patni" -> Rekha Pawar). If top two scores are within 0.05 -> `ambiguous` with both candidates. Below 0.75 -> `unknown`.
7. **Confirm words**: yes = haan, ha, haa, ho, hoy, barobar, sahi, theek, ok, हाँ, हो, बरोबर, सही. no = nahi, nahin, nako, galat, नाही, नहीं, गलत. "nahi, Hb 8.9" -> `{kind:"confirm", value:"no", correction:{hb:8.9}}`.
8. **Intents**: DUE_TODAY: "aaj kaun kaun baaki", "aaj kiske ghar", "आज कोण बाकी". MONTH_TOTAL: "kitna bana", "kitne paise", "किती पैसे झाले". BUILD_CLAIM: "claim banao", "claim bana do", "claim तयार कर".
9. **Safety** (lib/safety.ts): Hb outside 3 to 20, systolic outside 60 to 250, diastolic outside 30 to 150, weight outside 0.8 to 6 kg for newborns -> `OUT_OF_RANGE` (UI forces re-check). Hb < 7 -> `REFERRAL` and the ONLY extra text allowed is:
   - hi: "Hb bahut kam hai. Turant ANM ya PHC ko refer karein."
   - mr: "Hb खूप कमी आहे. लगेच ANM किंवा PHC कडे पाठवा."
10. **Quotes**: for each field, the shortest exact substring of the ORIGINAL input that produced it (for example "Hb 9.8", "chautha ANC", "BP 110 by 70"). Drop any field without a quote.

## Gemini path (/api/extract)
Only when `GEMINI_API_KEY` is set. System prompt: extract only what was said, never infer readings, never compute money, never give advice, `source_quotes[field]` must be exact substrings, use the enum values above, keep names as spoken. Send the utterance plus the list of beneficiary names, husband names and hamlets. Validate with zod; drop fields whose quote is not a substring; then run name matching and safety in code exactly as the rule path does. Timeout 4 s; any error -> rules. Response always includes `engine`.

## Core fixtures (must pass 100%). Full list in docs/fixtures/utterances.json
See the JSON file; it has expected outputs for each input. The parser-voice agent adds at least 30 more (target 60+), including Devanagari-only and Marathi-only variants, Flow-style punctuation ("Aaj Rekha Pawar ka chautha ANC hua. BP 110/70, Hb 9.8."), and noise words ("haan toh", "matlab", "woh").
