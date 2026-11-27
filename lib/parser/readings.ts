import { canon, type Tok } from "./normalise";
import { parseNumberAt } from "./numbers";

const set = (s: string) => new Set(s.split(/\s+/).map(canon));
const HB = set("hb hemoglobin haemoglobin hemoglobin haimoglobin hbi echbi echabi hbgm");
const BP = set("bp bipi bpi pressure blood");
const WEIGHT = set("vajan vajn weight wajan vazan vajana vajanachi");
const SKIP = set("hai he ahe aahe tha thi the aaya aayi aala ka ki ko ke is hua jhala jhale hota to toh bhi tak ne");
const BP_SEP = set("by bai bay over upar var");
const BP_LOW = set("niche neeche khali");
const UNIT = set("kilo kg kilogram kilogramme kilu");

export interface ReadingHit {
  field: "bp" | "hb" | "weightKg";
  bpSys?: number;
  bpDia?: number;
  value?: number;
  a: number; // first token (keyword)
  b: number; // last token
}

export function findReadings(toks: Tok[], lo: number, hi: number, used: boolean[]): ReadingHit[] {
  const hits: ReadingHit[] = [];
  const mark = (a: number, b: number) => { for (let k = a; k <= b; k++) used[k] = true; };
  for (let i = lo; i <= hi; i++) {
    const t = toks[i];
    if (used[i] || t.type !== "word") continue;
    const kind = HB.has(t.t) ? "hb" : BP.has(t.t) ? "bp" : WEIGHT.has(t.t) ? "weightKg" : null;
    if (!kind) continue;
    let j = i + 1;
    if (kind === "bp" && t.t === canon("blood") && toks[j]?.t === canon("pressure")) j++;
    let skipped = 0;
    while (j <= hi && toks[j] && toks[j].type === "word" && SKIP.has(toks[j].t) && skipped < 2) { j++; skipped++; }
    if (kind === "bp") {
      while (j <= hi && toks[j] && toks[j].type === "word" && (toks[j].t === canon("upar") || toks[j].t === canon("var"))) j++;
    }
    if (j > hi) continue;
    const n1 = parseNumberAt(toks, j);
    if (!n1 || n1.end > hi) continue;
    if (kind === "bp") {
      let k = n1.end + 1;
      let sawSep = false;
      while (k <= hi && toks[k] && (toks[k].type === "slash" || (toks[k].type === "word" && (BP_SEP.has(toks[k].t) || BP_LOW.has(toks[k].t))))) { k++; sawSep = true; }
      const n2 = k <= hi ? parseNumberAt(toks, k) : null;
      if (n2 && n2.end <= hi && (sawSep || (n2.value >= 30 && n2.value <= 150))) {
        hits.push({ field: "bp", bpSys: n1.value, bpDia: n2.value, a: i, b: n2.end });
        mark(i, n2.end);
      } else {
        hits.push({ field: "bp", bpSys: n1.value, a: i, b: n1.end });
        mark(i, n1.end);
      }
      continue;
    }
    let end = n1.end;
    if (kind === "weightKg" && toks[end + 1] && toks[end + 1].type === "word" && UNIT.has(toks[end + 1].t) && end + 1 <= hi) end++;
    hits.push({ field: kind, value: n1.value, a: i, b: end });
    mark(i, end);
  }
  return hits;
}
