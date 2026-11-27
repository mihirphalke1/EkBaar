import type { ServiceCode } from "./types";

export interface ServiceHit {
  service: ServiceCode;
  /** [start, end) in the segment text where the keyword was seen (for the quote). */
  at: [number, number];
}

const re = (s: string) => new RegExp(s, "i");

const R = {
  anc: re("\\banc\\b|\\bjanch\\w*|\\btapas\\w*|\\bgarbh\\w*|\\bchekap\\b|\\bchekup\\b"),
  hbnc: re("\\bhbnc\\b|\\bnavjat\\w*|\\bnavajat\\w*|\\bnay[ae] bach\\w*"),
  hbyc: re("\\bhbyc\\b"),
  jsy: re("\\bdeliveri\\b|\\bdelivery\\b|\\bprasut\\w*|\\bdavakhan\\w*"),
  tb: re("\\b(tb|tibi)\\w*"),
  tbDone: re("\\bpur\\w*|\\bcomplet\\w*|\\bkhatam\\b|\\bkhatm\\b|\\bsamapt\\w*|\\bsampl\\w*|\\bpura\\b"),
  nikshay: re("\\bnikshay\\w*|\\bniksha\\w*|\\bbank jod\\w*|\\bbank seed\\w*|\\bseeding\\b"),
  ppiucd: re("\\bp+iu?cd\\b|\\bcop+er[ -]?t\\b|\\bcoper[ -]?t\\b"),
  imm: re("\\bteek\\w*|\\btik[ae]\\w*|\\blasi\\w*|\\bvaccin\\w*|\\bimmuni\\w*|\\bbcg\\b|\\bopv\\b|\\bpenta\\w*|\\bmr\\b|\\brota\\b|\\bpcv\\b|\\bdpt\\b|\\bipv\\b"),
  full: re("\\bfull\\b|\\bsampurn\\w*|\\bcomplet\\w*"),
  all: re("\\b(sab|sabhi|sare|sari|sarv\\w*|saare)\\b"),
  done: re("\\bpur\\w*|\\bcomplet\\w*|\\bkhatam\\b"),
};

const VACCINES: [RegExp, string][] = [
  [re("\\bbcg\\b"), "BCG"],
  [re("\\bopv\\b"), "OPV"],
  [re("\\bpenta\\w*"), "Penta"],
  [re("\\bmr\\b"), "MR"],
  [re("\\brota\\w*"), "Rota"],
  [re("\\bpcv\\b"), "PCV"],
  [re("\\bdpt\\b"), "DPT"],
  [re("\\bipv\\b"), "IPV"],
];

export function vaccineAt(text: string): { name: string; at: [number, number] } | null {
  for (const [r, name] of VACCINES) {
    const m = r.exec(text);
    if (m) return { name, at: [m.index, m.index + m[0].length] };
  }
  return null;
}

function hit(m: RegExpExecArray | null, service: ServiceCode): ServiceHit | null {
  return m ? { service, at: [m.index, m.index + m[0].length] } : null;
}

export interface ServiceInput {
  text: string; // canonical segment text
  hasDay: boolean;
  hasMonths: boolean;
}

/** Keyword based service detection. Order matters; see docs/PARSER_SPEC.md section 4. */
export function detectService(inp: ServiceInput): ServiceHit | null {
  const t = inp.text;
  const imm = R.imm.exec(t);
  if (imm) {
    const full = R.full.exec(t) ?? (R.all.test(t) && R.done.test(t) ? R.all.exec(t) : null);
    if (full) return { service: "FULL_IMMUNISATION", at: [imm.index, imm.index + imm[0].length] };
    return hit(imm, "IMMUNISATION");
  }
  const tb = R.tb.exec(t);
  if (tb) {
    if (R.tbDone.test(t)) return hit(tb, "TB_COMPLETION");
    return hit(tb, "TB_SUPPORT");
  }
  const nk = R.nikshay.exec(t);
  if (nk) return hit(nk, "NIKSHAY_SEEDING");
  const pp = R.ppiucd.exec(t);
  if (pp) return hit(pp, "PPIUCD");
  const hbyc = R.hbyc.exec(t);
  if (hbyc) return hit(hbyc, "HBYC");
  const anc = R.anc.exec(t);
  if (anc && !inp.hasDay) return hit(anc, "ANC");
  const hbnc = R.hbnc.exec(t);
  if (hbnc) return hit(hbnc, "HBNC");
  if (inp.hasDay) return { service: "HBNC", at: [0, 0] };
  if (anc) return hit(anc, "ANC");
  if (inp.hasMonths) return { service: "HBYC", at: [0, 0] };
  const jsy = R.jsy.exec(t);
  if (jsy) return hit(jsy, "JSY_DELIVERY");
  return null;
}

export function hasAnyServiceWord(text: string): boolean {
  return [R.anc, R.hbnc, R.hbyc, R.jsy, R.tb, R.nikshay, R.ppiucd, R.imm].some((r) => r.test(text));
}
