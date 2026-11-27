// Incentive catalog. Every amount and rule comes from docs/RULEBOOK.md (NHM ASHA Incentives list, July 2025).
// Proof requirements are prototype assumptions, labelled so in the UI.

export type ItemCode =
  | "JSY_ANC"
  | "JSY_DELIVERY"
  | "HBNC"
  | "HBYC_VISIT"
  | "FULL_IMMUNISATION"
  | "COMPLETE_IMMUNISATION_1_2"
  | "TB_COMPLETION"
  | "NIKSHAY_SEEDING"
  | "PPIUCD_ESCORT";

export type Area = "rural" | "urban";

export interface Trilingual {
  en: string;
  hi: string;
  mr: string;
}

export interface CatalogItem {
  code: ItemCode;
  label: Trilingual;
  /** Integer rupees. For HBYC_VISIT the amount is per visit. */
  amount: { rural: number; urban: number };
  /** Trigger in plain English. */
  trigger: string;
  /** Completion rule in plain English. */
  completionRule: string;
  /** Proof labels required (prototype assumption). Empty means no proof. */
  proofRequired: string[];
  notes?: string;
}

export const ANC_VISITS_REQUIRED = 4;
/** HBNC visit days after delivery, institutional delivery. */
export const HBNC_DAYS_INSTITUTIONAL = [3, 7, 14, 21, 28, 42] as const;
/** HBNC visit days after delivery, home delivery (day 1 added). */
export const HBNC_DAYS_HOME = [1, 3, 7, 14, 21, 28, 42] as const;
/** HBYC visit child ages in months, one line per visit, max 5. */
export const HBYC_MONTHS = [3, 6, 9, 12, 15] as const;
/** Nikshay seeding must happen within this many days of treatment start. */
export const NIKSHAY_WINDOW_DAYS = 15;
/** A missed HBYC due month becomes "earned but not claimed" after this many days. */
export const HBYC_GRACE_DAYS = 7;

export const STATE_ITEMS_NOTE: Trilingual = {
  en: "State and fixed items not modelled in this prototype",
  hi: "राज्य और तय मासिक मदें इस प्रोटोटाइप में शामिल नहीं हैं",
  mr: "राज्य आणि निश्चित मासिक बाबी या प्रोटोटाइपमध्ये नाहीत",
};

export const PROOF_NOTE: Trilingual = {
  en: "Proof: prototype rule",
  hi: "प्रमाण: प्रोटोटाइप नियम",
  mr: "पुरावा: प्रोटोटाइप नियम",
};

const MCP_ANC = "MCP card ANC page";
const MCP_IMM = "MCP card immunisation page";

export const CATALOG: Record<ItemCode, CatalogItem> = {
  JSY_ANC: {
    code: "JSY_ANC",
    label: {
      en: "Ensuring antenatal care for the woman (JSY)",
      hi: "गर्भवती महिला की प्रसव पूर्व जाँच सुनिश्चित करना (जेएसवाय)",
      mr: "गर्भवती महिलेची प्रसूतीपूर्व तपासणी सुनिश्चित करणे (जेएसवाय)",
    },
    amount: { rural: 300, urban: 200 },
    trigger: "ANC visit 4 recorded",
    completionRule: "Once per pregnancy, when ANC visit 4 is recorded (ancVisitsRequired = 4, configurable)",
    proofRequired: [MCP_ANC],
    notes: "Paid once per pregnancy at ANC 4 (interpretation of the NHM list; configurable).",
  },
  JSY_DELIVERY: {
    code: "JSY_DELIVERY",
    label: {
      en: "Facilitating institutional delivery (JSY)",
      hi: "संस्थागत प्रसव में सहयोग (जेएसवाय)",
      mr: "संस्थात्मक प्रसूतीस मदत (जेएसवाय)",
    },
    amount: { rural: 300, urban: 200 },
    trigger: "JSY_DELIVERY event recorded",
    completionRule: "Once per pregnancy, when a JSY_DELIVERY event is recorded",
    proofRequired: ["Discharge slip"],
  },
  HBNC: {
    code: "HBNC",
    label: {
      en: "Home-based newborn care visits",
      hi: "घर पर नवजात की देखभाल के दौरे (एचबीएनसी)",
      mr: "घरी नवजात बालकाची काळजी भेटी (एचबीएनसी)",
    },
    amount: { rural: 250, urban: 250 },
    trigger: "All HBNC visits recorded",
    completionRule:
      "Institutional delivery: all six visits on days 3, 7, 14, 21, 28, 42. Home delivery: seven visits, days 1, 3, 7, 14, 21, 28, 42. No partial payment.",
    proofRequired: ["HBNC format signed by ANM"],
    notes: "EkBaar prints the HBNC format for the ANM to sign.",
  },
  HBYC_VISIT: {
    code: "HBYC_VISIT",
    label: {
      en: "Home-based young child care visit",
      hi: "घर पर छोटे बच्चे की देखभाल का दौरा (एचबीवायसी)",
      mr: "घरी लहान बालकाची काळजी भेट (एचबीवायसी)",
    },
    amount: { rural: 50, urban: 50 },
    trigger: "HBYC visit at child age 3, 6, 9, 12 or 15 months",
    completionRule: "One line per visit at child age 3, 6, 9, 12, 15 months (max 5)",
    proofRequired: ["HBYC card"],
    notes: "Amount is per visit.",
  },
  FULL_IMMUNISATION: {
    code: "FULL_IMMUNISATION",
    label: {
      en: "Full immunisation of child under one year",
      hi: "एक साल से छोटे बच्चे का पूरा टीकाकरण",
      mr: "एक वर्षाखालील बालकाचे संपूर्ण लसीकरण",
    },
    amount: { rural: 100, urban: 100 },
    trigger: "Full immunisation recorded before age 12 months",
    completionRule: "Once per child, when full immunisation is recorded before age 12 months",
    proofRequired: [MCP_IMM],
  },
  COMPLETE_IMMUNISATION_1_2: {
    code: "COMPLETE_IMMUNISATION_1_2",
    label: {
      en: "Complete immunisation between 1 and 2 years",
      hi: "1 से 2 साल के बीच पूरा टीकाकरण",
      mr: "1 ते 2 वर्षांदरम्यान संपूर्ण लसीकरण",
    },
    amount: { rural: 75, urban: 75 },
    trigger: "Complete immunisation recorded at age 12 to 24 months",
    completionRule: "Once per child, age 12 to 24 months",
    proofRequired: [MCP_IMM],
  },
  TB_COMPLETION: {
    code: "TB_COMPLETION",
    label: {
      en: "Honorarium to treatment supporter, drug-susceptible TB, on completion or cure",
      hi: "दवा-संवेदनशील टीबी में उपचार सहायक का मानदेय, इलाज पूरा या ठीक होने पर",
      mr: "औषध-संवेदनशील क्षयरोगात उपचार सहाय्यकाचा मानधन, उपचार पूर्ण किंवा बरा झाल्यावर",
    },
    amount: { rural: 1000, urban: 1000 },
    trigger: "TB_COMPLETION event recorded",
    completionRule: "Once per patient, when TB_COMPLETION is recorded",
    proofRequired: ["Nikshay outcome or treatment card"],
  },
  NIKSHAY_SEEDING: {
    code: "NIKSHAY_SEEDING",
    label: {
      en: "Bank details seeded in Nikshay within 15 days of treatment start",
      hi: "इलाज शुरू होने के 15 दिन में निक्षय में बैंक विवरण दर्ज",
      mr: "उपचार सुरू झाल्यापासून 15 दिवसांत निक्षयमध्ये बँक तपशील नोंद",
    },
    amount: { rural: 50, urban: 50 },
    trigger: "Seeding recorded within 15 days of treatment start",
    completionRule: "Once per patient, only if seeding date minus tbStartDate is 15 days or less",
    proofRequired: [],
  },
  PPIUCD_ESCORT: {
    code: "PPIUCD_ESCORT",
    label: {
      en: "Escorting for PPIUCD or PAIUCD insertion",
      hi: "पीपीआययूसीडी या पीएआययूसीडी के लिए साथ ले जाना",
      mr: "पीपीआययूसीडी किंवा पीएआययूसीडी साठी सोबत नेणे",
    },
    amount: { rural: 300, urban: 300 },
    trigger: "PPIUCD event recorded",
    completionRule: "Once per case",
    proofRequired: ["Facility record"],
  },
};

export const CATALOG_LIST: CatalogItem[] = Object.values(CATALOG);

export function amountFor(code: ItemCode, area: Area = "rural"): number {
  return CATALOG[code].amount[area];
}

export function isItemCode(code: string): code is ItemCode {
  return Object.prototype.hasOwnProperty.call(CATALOG, code);
}
