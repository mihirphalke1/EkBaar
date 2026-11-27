import { canon, type Tok } from "./normalise";

const HINDI = `shunya ek do teen char panch chhe saat aath nau das
gyarah barah terah chaudah pandrah solah satrah atharah unnis
bees ikkis baees teis chaubis pachchis chhabbis sattais atthais untis
tees ikattis battis taintis chauntis paintis chhattis saintis adtis unchalis
chalis iktalis bayalis taitalis chauvalis paintalis chhiyalis saintalis adtalis unchas
pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath
saath iksath baasath tirsath chausath painsath chhiyasath sarsath adsath unhattar
sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satahattar athahattar unyasi
assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi atthasi navasi
nabbe ikyanave baanave tiranave chauranave pachanave chhiyanave sattanave atthanave ninyanave`.split(/\s+/);

const MARATHI = `shunya ek don tin char pach saha sat aath nau daha
akra bara tera chauda pandhra sola satra athra ekonvis
vis ekvis bavis tevis chovis pachvis sahavis sattavis athavis ekonatis
tis ekatis battis tettis chauntis pastis chhatis sadtis adtis ekonchalis
chalis ekechalis bechalis tetchalis chauchalis pastichalis sahechalis setchalis adchalis ekonpannas
pannas ekkavan bavan tepann chauvann pannavan chhappan sattavan atthavan ekonsath
sath ekasath basath tirsath chausath pasasth sahasath sadsath adsath ekonsattar
sattar ekahattar bahattar tehattar chauhattar pachahattar shahattar sattahattar ahattar ekonaishi
ashi ekyaishi byaishi tryaishi chaurayaishi pachyaishi shyaishi saptyaishi aththyaishi ekonanavvad
navvad ekyanavv byanavv tryanavv chauryanavv pachyanavv shanavv saptyanavv aththyanavv ekonshe`.split(/\s+/);

const ENGLISH: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
};

export const NUM: Map<string, number> = new Map();
const ENGLISH_TENS = new Set<string>();
function add(word: string, v: number) {
  const k = canon(word);
  if (!NUM.has(k)) NUM.set(k, v);
}
// Common alternative spellings first (so they win over any accidental collision).
for (const [w, v] of Object.entries({ chah: 6, chhah: 6, che: 6, do: 2, don: 2, dahaa: 10, nav: 9, ainshi: 80, ainsi: 80, ath: 8, saat: 7, sat: 7, panc: 5 })) add(w, v);
HINDI.forEach((w, i) => add(w, i));
MARATHI.forEach((w, i) => add(w, i));
for (const [w, v] of Object.entries(ENGLISH)) { add(w, v); if (v >= 20 && v % 10 === 0) ENGLISH_TENS.add(canon(w)); }

const HUNDRED = new Set(["sau", "sho", "she", "shambhar", "hundred", "shey", "so"].map(canon));
const POINT = new Set(["point", "poin", "paint", "pwaint", "dashamlav", "dashansh", "dasamlav", "dot", "decimal"].map(canon));
const FRACTION: Record<string, number> = {};
for (const w of ["sadhe", "sade", "sadhey"]) FRACTION[canon(w)] = 0.5;
for (const w of ["savva", "sava", "sawa"]) FRACTION[canon(w)] = 0.25;
for (const w of ["paune", "paun", "pone"]) FRACTION[canon(w)] = -0.25;
const SPECIAL: Record<string, number> = {};
for (const w of ["dedh", "dedha", "deadh"]) SPECIAL[canon(w)] = 1.5;
for (const w of ["dhai", "adhai", "adich", "aadich", "dhayi"]) SPECIAL[canon(w)] = 2.5;

export function isNumberWord(w: string): boolean {
  return NUM.has(w) || HUNDRED.has(w) || w in FRACTION || w in SPECIAL || POINT.has(w);
}

function lev1(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

export function lookupNumberWord(w: string, fuzzy = true): number | undefined {
  const v = NUM.get(w);
  if (v !== undefined) return v;
  if (!fuzzy || w.length < 5) return undefined;
  let found: number | undefined;
  for (const [k, val] of NUM) {
    if (k.length >= 5 && lev1(w, k)) {
      if (found !== undefined && found !== val) return undefined;
      found = val;
    }
  }
  return found;
}

interface NumRes { value: number; end: number }

function unitWord(tok: Tok | undefined): number | undefined {
  if (!tok || tok.type !== "word") return undefined;
  return lookupNumberWord(tok.t);
}

function wordInt(toks: Tok[], i: number): NumRes | null {
  const t = toks[i];
  if (!t || t.type !== "word") return null;
  let value: number;
  let j = i;
  let englishTens = false;
  if (HUNDRED.has(t.t) && t.t !== canon("so") && t.t !== canon("she") && t.t !== canon("sho")) {
    value = 100;
  } else {
    const att = /^(.+?)(she|sho|shey|sau)$/.exec(t.t);
    const direct = lookupNumberWord(t.t);
    if (direct === undefined && att && NUM.has(att[1]) && (NUM.get(att[1]) as number) >= 1 && (NUM.get(att[1]) as number) <= 9) {
      value = (NUM.get(att[1]) as number) * 100;
      return withTail(toks, i, value);
    }
    if (direct === undefined) return null;
    value = direct;
    englishTens = ENGLISH_TENS.has(t.t);
  }
  const next = toks[j + 1];
  if (value >= 1 && value <= 9 && next && next.type === "word" && HUNDRED.has(next.t)) {
    value *= 100;
    j++;
    return withTail(toks, j, value);
  }
  if (value === 100) return withTail(toks, j, value);
  if (englishTens) {
    const u = unitWord(toks[j + 1]);
    if (u !== undefined && u >= 1 && u <= 9) return { value: value + u, end: j + 1 };
  }
  return { value, end: j };
}

function withTail(toks: Tok[], j: number, value: number): NumRes {
  const nx = toks[j + 1];
  if (nx) {
    if (nx.type === "num" && /^\d{1,2}$/.test(nx.t)) return { value: value + Number(nx.t), end: j + 1 };
    const u = unitWord(nx);
    if (u !== undefined && u >= 1 && u < 100 && !POINT.has(nx.t)) return { value: value + u, end: j + 1 };
  }
  return { value, end: j };
}

function digitAt(tok: Tok | undefined): number | undefined {
  if (!tok) return undefined;
  if (tok.type === "num" && /^\d$/.test(tok.t)) return Number(tok.t);
  if (tok.type === "word") {
    const v = NUM.get(tok.t);
    if (v !== undefined && v >= 0 && v <= 9) return v;
  }
  return undefined;
}

/**
 * Read a number starting at token i: digits ("9.8", "110"), words ("ek sau das", "nau point aath"),
 * and the fractions sadhe / savva / paune / dedh / dhai.
 */
export function parseNumberAt(toks: Tok[], i: number): NumRes | null {
  const t = toks[i];
  if (!t) return null;
  if (t.type === "word") {
    if (t.t in FRACTION) {
      const n = parseNumberAt(toks, i + 1);
      if (!n || !Number.isInteger(n.value)) return null;
      return { value: n.value + FRACTION[t.t], end: n.end };
    }
    if (t.t in SPECIAL) return { value: SPECIAL[t.t], end: i };
  }
  let base: NumRes | null = null;
  if (t.type === "num") base = { value: parseFloat(t.t), end: i };
  else if (t.type === "word") base = wordInt(toks, i);
  if (!base) return null;
  if (Number.isInteger(base.value)) {
    const pt = toks[base.end + 1];
    if (pt && pt.type === "word" && POINT.has(pt.t)) {
      let digits = "";
      let k = base.end + 2;
      while (digits.length < 2) {
        const d = digitAt(toks[k]);
        if (d === undefined) break;
        digits += String(d);
        k++;
      }
      if (digits) return { value: parseFloat(`${base.value}.${digits}`), end: k - 1 };
    }
  }
  return base;
}
