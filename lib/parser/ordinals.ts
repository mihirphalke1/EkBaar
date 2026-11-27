import { canon, type Tok } from "./normalise";
import { lookupNumberWord, parseNumberAt } from "./numbers";

const ORD_SRC: Record<number, string> = {
  1: "pehla pehli pehle pahla pahila pahili pahile pahilya pahlya pehlya first pratham",
  2: "dusra dusri dusre doosra dusara dusari dusrya dusarya second dutiya",
  3: "teesra tisra tisara tisari teesri tisre tisrya tisarya third",
  4: "chautha chauthi chauthe chotha chothi chauthya chothya fourth",
  5: "paanchva panchva pachva paanchve panchvi pachvi pachve pachvya pachavya panchvya fifth",
  6: "chhatha chhatva chhathi chhata sahava sahavi sahave sahavya sixth",
  7: "saatva satva saatve satve satavya satvya satavi saatvi saatvi seventh",
  8: "aathva athva athve athavya aathvi athavi athvya eighth",
  9: "nauva navva navve navvya navavya navavi ninth",
  10: "dasva dasve dahava dahavya dahavi tenth",
};
const ORD = new Map<string, number>();
for (const [v, words] of Object.entries(ORD_SRC)) for (const w of words.split(/\s+/)) ORD.set(canon(w), Number(v));

function lev1(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

export function isOrdinalExact(w: string): boolean { return ORD.has(w); }

export function lookupOrdinal(w: string): number | undefined {
  const v = ORD.get(w);
  if (v !== undefined) return v;
  if (w.length < 6) return undefined;
  let found: number | undefined;
  for (const [k, val] of ORD) {
    if (k.length >= 5 && lev1(w, k)) {
      if (found !== undefined && found !== val) return undefined;
      found = val;
    }
  }
  return found;
}

const NUM_ORD_SUFFIX = new Set(["th", "rd", "nd", "st", "va", "vi", "ve", "vya", "vaa", "vin"].map(canon));

/** An ordinal at token i: a word ("chautha", "saatve") or digits + suffix ("7ve", "4th"). Returns end token. */
export function ordinalAt(toks: Tok[], i: number): { value: number; end: number } | null {
  const t = toks[i];
  if (!t) return null;
  if (t.type === "word") {
    const v = lookupOrdinal(t.t);
    return v === undefined ? null : { value: v, end: i };
  }
  if (t.type === "num" && /^\d{1,3}$/.test(t.t)) {
    const nx = toks[i + 1];
    if (nx && nx.type === "word" && NUM_ORD_SUFFIX.has(nx.t) ) return { value: Number(t.t), end: i + 1 };
  }
  return null;
}

const isDay = (w: string) => /^(din|dina|dino|div[as]\w*|day|days)$/.test(w);
const isMonth = (w: string) => /^(mahin\w*|mahn\w*|month\w*|mas)$/.test(w);
const isTarikh = (w: string) => /^(tarikh\w*|tarik\w*|tarkh\w*|tarek\w*)$/.test(w);

export interface VisitFields {
  visitNumber?: { value: number; a: number; b: number };
  visitDay?: { value: number; a: number; b: number };
  childAgeMonths?: { value: number; a: number; b: number };
  dose?: { value: number; a: number; b: number };
  dateDay?: { value: number; a: number; b: number };
  ordinals: { value: number; a: number; b: number }[];
}

/**
 * Find day / month / ordinal phrases in tokens [lo, hi]. Tokens already used (readings) are skipped.
 * Results are token index ranges; the caller turns them into quotes.
 */
export function findVisitFields(toks: Tok[], lo: number, hi: number, used: boolean[]): VisitFields {
  const res: VisitFields = { ordinals: [] };
  const free = (i: number) => i >= lo && i <= hi && !used[i];
  for (let i = lo; i <= hi; i++) {
    if (!free(i)) continue;
    const t = toks[i];
    // "day 7"
    if (t.type === "word" && /^(day)$/.test(t.t) && toks[i + 1] && toks[i + 1].type === "num" && free(i + 1) && !res.visitDay) {
      res.visitDay = { value: Number(toks[i + 1].t), a: i, b: i + 1 };
      continue;
    }
    // ordinal or number followed by din / mahine / tarikh
    const ord = ordinalAt(toks, i);
    const nxtIdx = (ord ? ord.end : i) + 1;
    const nxt = toks[nxtIdx];
    if (ord && nxt && nxt.type === "word" && isDay(nxt.t) && !res.visitDay) {
      res.visitDay = { value: ord.value, a: i, b: nxtIdx };
      i = nxtIdx;
      continue;
    }
    if (ord && nxt && nxt.type === "word" && isMonth(nxt.t) && !res.childAgeMonths) {
      res.childAgeMonths = { value: ord.value, a: i, b: nxtIdx };
      i = nxtIdx;
      continue;
    }
    if (ord) {
      res.ordinals.push({ value: ord.value, a: i, b: ord.end });
      i = ord.end;
      continue;
    }
    if (t.type === "num" || (t.type === "word" && lookupNumberWord(t.t, false) !== undefined)) {
      const n = parseNumberAt(toks, i);
      if (n && n.end + 1 <= hi + 1) {
        const after = toks[n.end + 1];
        if (after && after.type === "word") {
          if (isDay(after.t) && !res.visitDay && Number.isInteger(n.value)) {
            res.visitDay = { value: n.value, a: i, b: n.end + 1 };
            i = n.end + 1;
            continue;
          }
          if (isMonth(after.t) && !res.childAgeMonths && Number.isInteger(n.value)) {
            res.childAgeMonths = { value: n.value, a: i, b: n.end + 1 };
            i = n.end + 1;
            continue;
          }
          if (isTarikh(after.t) && !res.dateDay && n.value >= 1 && n.value <= 31) {
            res.dateDay = { value: n.value, a: i, b: n.end + 1 };
            i = n.end + 1;
            continue;
          }
        }
      }
    }
  }
  return res;
}
