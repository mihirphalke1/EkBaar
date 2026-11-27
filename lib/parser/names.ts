import { canon, type Norm, type Tok, tokenize } from "./normalise";
import { isNumberWord, NUM } from "./numbers";
import { isOrdinalExact } from "./ordinals";
import type { BeneficiaryLite, BeneficiaryRef, ServiceCode } from "./types";

// ---- similarity -----------------------------------------------------------------

function jaro(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const am = new Array(a.length).fill(false);
  const bm = new Array(b.length).fill(false);
  let m = 0;
  for (let i = 0; i < a.length; i++) {
    const lo = Math.max(0, i - range);
    const hi = Math.min(b.length - 1, i + range);
    for (let j = lo; j <= hi; j++) {
      if (!bm[j] && a[i] === b[j]) { am[i] = bm[j] = true; m++; break; }
    }
  }
  if (!m) return 0;
  let t = 0;
  let k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!am[i]) continue;
    while (!bm[k]) k++;
    if (a[i] !== b[k]) t++;
    k++;
  }
  return (m / a.length + m / b.length + (m - t / 2) / m) / 3;
}

export function jaroWinkler(a: string, b: string): number {
  const j = jaro(a, b);
  let p = 0;
  while (p < 4 && p < a.length && p < b.length && a[p] === b[p]) p++;
  return j + p * 0.1 * (1 - j);
}

/** Consonant skeleton: keeps the first letter, drops vowels and h (rekha -> rk). */
export function skeleton(word: string): string {
  const s = canon(word).replace(/ksh/g, "ks").replace(/chh|ch/g, "c").replace(/sh/g, "s").replace(/([kgjtdbp])h/g, "$1");
  if (!s) return s;
  return s[0] + s.slice(1).replace(/[aeiouyh]/g, "");
}

function roman(word: string): string {
  return canon(word).replace(/chh/g, "ch").replace(/([kgjtdbp])h/g, "$1").replace(/sh/g, "s");
}

export function nameSim(spoken: string, name: string): number {
  const a = canon(spoken);
  const b = canon(name);
  if (a === b) return 1;
  return 0.5 * jaroWinkler(skeleton(a), skeleton(b)) + 0.5 * jaroWinkler(roman(a), roman(b));
}

// ---- stop words (never part of a name) -------------------------------------------

const STOP = new Set(
  `aaj kal parso haan han toh to matlab woh wo vo mera meri mere is us ye yeh arre are acha accha achha ji suno sunie dekho dekhiye madam didi tai bhabhi
aur ani phir nantar fir tab abhi ab bas bilkul
hua hui hue hoga hogi tha thi the kiya kiye kiyi kar kari kele keli kela zala zali zale jhala jhali jhale jhal gaya gayi gaye gele geli ho hai hain hota hoti he ahe aahe aaya aayi aaye aala aali diya di dil dile dili laga lagi lage liya li lia hone hoy hou hoon
ka ki ke ko cha chi che chya la na ne se me mein mai madhe sathi wali wale vali vale ki
visit bhet bhetla bhetli bhetala bachcha bachche baccha bachhe bal bala balak shishu navjat naya naye nayi ghar ghari din dina divas divasa mahina mahine mahin mahinyat month months week hafte hafta sal saal varsh course dawai davai goli upchar upachar
tika teeka teeke tike lasi lasikaran vaccine checkup jaanch janch tapasani tapasni anc hbnc hbyc tb tibi nikshay delivery prasuti hospital davakhana pati patni biwi bayko wife husband navra mister
hb bp bipi echbi wajan vajan weight kilo kg kilogram hemoglobin haemoglobin pressure blood point sadhe sade savva paune dedh dhai by bai bay over upar var niche neeche khali
theek thik sahi barobar normal poora pura puri purn complete full sab sabhi sare sarv sari kuch bhi
bcg opv penta pentavalent mr rota pcv dpt ipv booster claim banao bana banado kitna kaun baaki baki
tarikh tarkh tarikhela tareekh nahi nahin nako galat ok okay yes no sirf`
    .split(/\s+/)
    .map(canon),
);
const RELATION = new Set("patni pati biwi bayko wife husband navra mister navryachi patichi".split(/\s+/).map(canon));
const PARTICLE = new Set("ka ki ke ko cha chi che chya la ne".split(/\s+/).map(canon));
const SUFFIXES = ["chya", "chi", "cha", "che"];

export function isStop(w: string): boolean {
  return STOP.has(w) || isNumberWord(w) || NUM.has(w) || isOrdinalExact(w) || /^(bac[ch]*[ae]\w*|bal(ach\w*)?)$/.test(w);
}

// ---- spans ----------------------------------------------------------------------

export interface NameSpan {
  a: number; // first token
  b: number; // last token
  /** token index of the particle that ended the span (or b when attached) */
  end: number;
  husband: boolean;
}

export interface NameIndex {
  list: BeneficiaryLite[];
  firstTokens: string[]; // all canon first/last tokens
  hamlets: string[];
}

export function buildIndex(list: BeneficiaryLite[]): NameIndex {
  const toks = new Set<string>();
  const hamlets = new Set<string>();
  for (const b of list) {
    for (const w of nameTokens(b)) toks.add(w);
    if (b.hamlet) hamlets.add(canon(b.hamlet));
  }
  return { list, firstTokens: [...toks], hamlets: [...hamlets] };
}

function nameTokens(b: BeneficiaryLite): string[] {
  const out: string[] = [];
  for (const src of [b.name, b.nameDevanagari ?? ""]) {
    for (const p of canon(src).split(/[^a-z]+/)) if (p && p !== "baby" && p !== "bal") out.push(p);
  }
  return out;
}

function stem(word: string): string[] {
  const forms = [word];
  for (const suf of SUFFIXES) {
    if (word.length > suf.length + 2 && word.endsWith(suf)) forms.push(word.slice(0, -suf.length));
  }
  return forms;
}

function vocabSim(idx: NameIndex, word: string): number {
  let best = 0;
  for (const f of stem(word)) for (const v of idx.firstTokens) best = Math.max(best, nameSim(f, v));
  return best;
}

function isHamlet(idx: NameIndex, w: string): boolean {
  return idx.hamlets.some((h) => nameSim(w, h) >= 0.93);
}

export function findSpans(norm: Norm, toks: Tok[], idx: NameIndex): NameSpan[] {
  const spans: NameSpan[] = [];
  const covered = new Set<number>();
  const breakBetween = (i: number, j: number) => /[.;!?,]/.test(norm.text.slice(toks[i].e, toks[j].s));
  const nameLike = (i: number) => toks[i].type === "word" && !isStop(toks[i].t) && !isHamlet(idx, toks[i].t) && toks[i].t.length >= 2;

  const grow = (end: number): number | null => {
    let a = end;
    if (!nameLike(end)) return null;
    while (end - a < 2 && a - 1 >= 0 && nameLike(a - 1) && !covered.has(a - 1) && !breakBetween(a - 1, a)) a--;
    return a;
  };
  const relationAfter = (k: number) => toks[k] && toks[k].type === "word" && RELATION.has(toks[k].t);

  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.type !== "word") continue;
    if (PARTICLE.has(t.t) && i > 0 && !breakBetween(i - 1, i)) {
      const a = grow(i - 1);
      if (a !== null && !covered.has(i - 1)) {
        spans.push({ a, b: i - 1, end: i, husband: relationAfter(i + 1) });
        for (let k = a; k <= i - 1; k++) covered.add(k);
      }
      continue;
    }
    // Marathi attached suffix: "pawarchi", "bhoirchya"
    if (!isStop(t.t) && !covered.has(i)) {
      for (const suf of SUFFIXES) {
        if (t.t.length > suf.length + 2 && t.t.endsWith(suf) && vocabSim(idx, t.t.slice(0, -suf.length)) >= 0.85 && vocabSim(idx, t.t) < 0.99) {
          const a = grow(i) ?? i;
          spans.push({ a, b: i, end: i, husband: relationAfter(i + 1) });
          for (let k = a; k <= i; k++) covered.add(k);
          break;
        }
      }
    }
  }
  // Names said without a particle: runs of tokens that clearly match the list.
  for (let i = 0; i < toks.length; i++) {
    if (covered.has(i) || !nameLike(i) || vocabSim(idx, toks[i].t) < 0.9) continue;
    let b = i;
    while (b + 1 < toks.length && !covered.has(b + 1) && nameLike(b + 1) && vocabSim(idx, toks[b + 1].t) >= 0.9 && b - i < 2 && !breakBetween(b, b + 1)) b++;
    spans.push({ a: i, b, end: b, husband: relationAfter(b + 1) });
    for (let k = i; k <= b; k++) covered.add(k);
  }
  return spans.sort((x, y) => x.a - y.a);
}

// ---- matching -------------------------------------------------------------------

const CATEGORY_FOR: Partial<Record<ServiceCode, string[]>> = {
  ANC: ["pregnant"],
  HBNC: ["mother_newborn"],
  HBYC: ["child"],
  IMMUNISATION: ["child"],
  FULL_IMMUNISATION: ["child"],
  JSY_DELIVERY: ["mother_newborn", "pregnant"],
  TB_SUPPORT: ["tb"],
  TB_COMPLETION: ["tb"],
  NIKSHAY_SEEDING: ["tb"],
  PPIUCD: ["mother_newborn"],
};

export interface MatchHints {
  husband?: string[]; // spoken husband name tokens (canon)
  hamlets?: string[]; // spoken hamlet tokens (canon)
  service?: ServiceCode;
}

function scoreOne(spoken: string[], b: BeneficiaryLite): number {
  const variants: string[][] = [];
  const en = canon(b.name).split(/[^a-z]+/).filter((p) => p && p !== "baby");
  variants.push(en);
  if (b.nameDevanagari) variants.push(canon(b.nameDevanagari).split(/[^a-z]+/).filter((p) => p && p !== "baby" && p !== "bal"));
  let best = 0;
  for (const nt of variants) {
    if (!nt.length) continue;
    let s: number;
    if (spoken.length === 1) {
      const first = nameSim(spoken[0], nt[0]);
      const last = nt.length > 1 ? nameSim(spoken[0], nt[nt.length - 1]) * 0.92 : 0;
      s = Math.max(first, last);
    } else {
      const used = new Set<number>();
      let sum = 0;
      let min = 1;
      for (const sp of spoken) {
        let bs = 0;
        let bi = -1;
        nt.forEach((n, i) => { if (used.has(i)) return; const v = nameSim(sp, n); if (v > bs) { bs = v; bi = i; } });
        if (bi >= 0) used.add(bi);
        sum += bs;
        min = Math.min(min, bs);
      }
      s = sum / spoken.length;
      if (min < 0.7) s *= 0.85;
      if (spoken.length < nt.length) s *= 0.97;
    }
    best = Math.max(best, s);
  }
  return best;
}

export function matchBeneficiary(spokenTokens: string[], spokenText: string, idx: NameIndex, hints: MatchHints = {}): BeneficiaryRef {
  // Strip Marathi suffix glued to the last token if it improves the match.
  const forms: string[][] = [spokenTokens];
  const last = spokenTokens[spokenTokens.length - 1];
  for (const f of stem(last).slice(1)) forms.push([...spokenTokens.slice(0, -1), f]);
  const scored = idx.list
    .map((b) => ({ b, s: Math.max(...forms.map((f) => scoreOne(f, b))) }))
    .sort((x, y) => y.s - x.s);
  const top = scored[0];
  if (!top || top.s < 0.75) return { match: "unknown", spoken: spokenText };
  let cands = scored.filter((x) => x.s >= top.s - 0.05);
  if (cands.length > 1 && hints.husband?.length) {
    const f = cands.filter((c) => hints.husband!.some((h) => nameSim(h, canon(c.b.husbandOrParent).split(/[^a-z]+/)[0] ?? "") >= 0.85));
    if (f.length >= 1) cands = f;
  }
  if (cands.length > 1 && hints.hamlets?.length) {
    const f = cands.filter((c) => hints.hamlets!.some((h) => nameSim(h, canon(c.b.hamlet)) >= 0.9));
    if (f.length >= 1) cands = f;
  }
  if (cands.length > 1 && hints.service && CATEGORY_FOR[hints.service]) {
    const f = cands.filter((c) => CATEGORY_FOR[hints.service!]!.includes(c.b.category));
    if (f.length >= 1) cands = f;
  }
  if (cands.length === 1) {
    return { match: cands[0].s >= 0.97 ? "exact" : "fuzzy", id: cands[0].b.id, spoken: spokenText };
  }
  return { match: "ambiguous", candidates: cands.slice(0, 4).map((c) => c.b.id), spoken: spokenText };
}

export function hamletHints(idx: NameIndex, toks: Tok[], a: number, b: number): string[] {
  const out: string[] = [];
  for (let i = a; i <= b; i++) if (toks[i].type === "word" && isHamlet(idx, toks[i].t)) out.push(toks[i].t);
  return out;
}

export { tokenize };
