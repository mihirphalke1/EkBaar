import { canon, type Norm, type Tok } from "./normalise";
import { findReadings } from "./readings";
import { findVisitFields } from "./ordinals";
import { parseNumberAt } from "./numbers";
import type { Correction, ParseResult } from "./types";

const set = (s: string) => new Set(s.split(/\s+/).map(canon));
const YES = set("haan han ha haa ho hoy hoi barobar sahi theek thik ok okay yes ji hanji bilkul right correct sachi");
const NO = set("nahi nahin nako nako galat no nope na nay chuk");

export function detectIntent(text: string): "DUE_TODAY" | "MONTH_TOTAL" | "BUILD_CLAIM" | null {
  const t = text;
  const claim = /\b(claim|clam|klem|clem|cleim)\b/.test(t);
  const make = /\b(ban|tayar|taiyar|tayyar|banva|nikal|bhar|kar|generate|karo)\w*/.test(t);
  const how = /\bkitn[aei]\b|\bkiti\b/.test(t);
  if (claim && make && !how) return "BUILD_CLAIM";
  if (/\bkitn[aei]\b[^]*\b(ban|paise|paisa|mil|hua|hue|rupay|claim|earn)\w*|\bkiti\b[^]*\b(paise|paisa|jhal|rupay|mil)\w*|\bkamai\b|\bkitne\s+paise/.test(t)) return "MONTH_TOTAL";
  if (claim && make) return "BUILD_CLAIM";
  const who = /\b(kaun|kon|kiske|kinke|kiski|konache|kise|kisse|kinko)\b/.test(t);
  const when = /\b(aj|ab|abhi|baki|bakhi|baqi|bacha|bache)\b/.test(t);
  if (who && when) return "DUE_TODAY";
  if (/\b(aj|aaj)\b[^]*\b(ke|ka|che)\s+kam\b|\bto ?do\b|\bdue today\b/.test(t) && !/\banc\b/.test(t)) return "DUE_TODAY";
  return null;
}

export function detectConfirm(
  norm: Norm,
  toks: Tok[],
  hasServiceWord: boolean,
): Extract<ParseResult, { kind: "confirm" }> | null {
  if (!toks.length) return null;
  let i = 0;
  if (toks[0].type === "word" && toks[0].t === canon("ji") && toks[1]?.type === "word" && (YES.has(toks[1].t) || NO.has(toks[1].t))) i = 1;
  const first = toks[i];
  if (!first || first.type !== "word") return null;
  const yes = YES.has(first.t);
  const no = NO.has(first.t);
  if (!yes && !no) return null;
  if (hasServiceWord) return null;
  const used: boolean[] = toks.map((_, k) => k <= i);
  const correction: Correction = {};
  for (const h of findReadings(toks, i + 1, toks.length - 1, used)) {
    if (h.field === "bp") {
      if (h.bpSys !== undefined) correction.bpSys = h.bpSys;
      if (h.bpDia !== undefined) correction.bpDia = h.bpDia;
    } else if (h.field === "hb") correction.hb = h.value;
    else correction.weightKg = h.value;
  }
  const vf = findVisitFields(toks, i + 1, toks.length - 1, used);
  if (vf.visitDay) correction.visitDay = vf.visitDay.value;
  if (vf.ordinals[0]) correction.visitNumber = vf.ordinals[0].value;
  if (Object.keys(correction).length === 0) {
    for (let k = i + 1; k < toks.length; k++) {
      if (used[k]) continue;
      const n = parseNumberAt(toks, k);
      if (n) { correction.value = n.value; break; }
    }
  }
  const out: Extract<ParseResult, { kind: "confirm" }> = { kind: "confirm", value: yes ? "yes" : "no", engine: "rules" };
  if (Object.keys(correction).length) out.correction = correction;
  return out;
}
