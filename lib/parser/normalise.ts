/**
 * Normalisation. The original text is never changed; we build a Roman, lower-case,
 * ASCII-digit skeleton and remember, for every skeleton character, which original
 * characters it came from. That lets every field quote an exact substring of the input.
 */

export interface Norm {
  original: string;
  text: string;
  /** For each char of `text`: first and last index (inclusive) in `original`. */
  starts: number[];
  ends: number[];
}

export interface Tok {
  t: string; // canonical text
  type: "num" | "word" | "slash";
  s: number; // index in norm.text
  e: number; // exclusive
}

// ---- Devanagari transliteration -------------------------------------------------

const CONS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "ny",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh",
  "ष": "sh", "स": "s", "ह": "h", "ळ": "l",
};
const IND_VOWEL: Record<string, string> = {
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri", "ए": "e", "ऐ": "ai",
  "ओ": "o", "औ": "au", "ऑ": "o", "ऍ": "e",
};
const MATRA: Record<string, string> = {
  "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
  "ॉ": "o", "ॅ": "e",
};
const DEV_DIGIT = "०१२३४५६७८९";

interface Unit { roman: string; kind: "cons" | "vowel" | "nasal"; hasVowel: boolean; explicit: boolean; s: number; e: number }

function isDevLetter(ch: string): boolean {
  return ch in CONS || ch in IND_VOWEL || ch in MATRA || ch === "ं" || ch === "ँ" || ch === "ः" || ch === "्" || ch === "़";
}

export function normalise(original: string): Norm {
  const out: string[] = [];
  const starts: number[] = [];
  const ends: number[] = [];
  const push = (str: string, s: number, e: number) => {
    for (const c of str) { out.push(c); starts.push(s); ends.push(e); }
  };

  let i = 0;
  while (i < original.length) {
    const ch = original[i];
    const dd = DEV_DIGIT.indexOf(ch);
    if (dd >= 0) { push(String(dd), i, i); i++; continue; }
    if (ch === "।") { push(".", i, i); i++; continue; }
    if (!isDevLetter(ch)) { push(ch.toLowerCase(), i, i); i++; continue; }

    // A Devanagari word: collect units.
    const units: Unit[] = [];
    while (i < original.length && isDevLetter(original[i])) {
      const c = original[i];
      if (c in CONS) {
        const s = i;
        let j = i + 1;
        if (original[j] === "़") j++;
        if (original[j] === "्") {
          units.push({ roman: CONS[c], kind: "cons", hasVowel: false, explicit: false, s, e: j });
          i = j + 1;
        } else if (original[j] in MATRA) {
          units.push({ roman: CONS[c] + MATRA[original[j]], kind: "cons", hasVowel: true, explicit: true, s, e: j });
          i = j + 1;
        } else {
          units.push({ roman: CONS[c] + "a", kind: "cons", hasVowel: true, explicit: false, s, e: j - 1 });
          i = j;
        }
      } else if (c in IND_VOWEL) {
        units.push({ roman: IND_VOWEL[c], kind: "vowel", hasVowel: true, explicit: true, s: i, e: i });
        i++;
      } else if (c === "ं" || c === "ँ") {
        units.push({ roman: "n", kind: "nasal", hasVowel: false, explicit: false, s: i, e: i });
        i++;
      } else if (c === "ः") {
        units.push({ roman: "h", kind: "nasal", hasVowel: false, explicit: false, s: i, e: i });
        i++;
      } else { i++; }
    }
    // Schwa deletion (inherent "a" is dropped at the end of a word and between syllables).
    for (let u = 0; u < units.length; u++) {
      const unit = units[u];
      let roman = unit.roman;
      if (unit.kind === "cons" && unit.hasVowel && !unit.explicit) {
        const next = units[u + 1];
        const last = !next;
        const prevHasVowel = u > 0 && units[u - 1].hasVowel;
        const nextMatra = next && next.kind === "cons" && next.explicit;
        if (last || (prevHasVowel && nextMatra)) roman = roman.slice(0, -1);
      }
      push(roman, unit.s, unit.e);
    }
  }

  return canonMap({ original, text: out.join(""), starts, ends });
}

/** Spelling folding so that "teesra", "tisra" and तीसरा meet in the same form. */
function canonMap(n: Norm): Norm {
  const out: string[] = [];
  const starts: number[] = [];
  const ends: number[] = [];
  const t = n.text;
  let p = 0;
  while (p < t.length) {
    const c = t[p];
    if (/[a-z]/.test(c)) {
      // collapse runs of the same letter
      let q = p;
      while (q + 1 < t.length && t[q + 1] === c) q++;
      let ch = c;
      const run = q - p + 1;
      if (run >= 2 && c === "e") ch = "i";
      else if (run >= 2 && c === "o") ch = "u";
      else if (c === "w") ch = "v";
      else if (c === "z") ch = "j";
      out.push(ch); starts.push(n.starts[p]); ends.push(n.ends[q]);
      p = q + 1;
    } else {
      out.push(c); starts.push(n.starts[p]); ends.push(n.ends[p]);
      p++;
    }
  }
  return { original: n.original, text: out.join(""), starts, ends };
}

/** Canonical form of a plain string (for keyword tables and beneficiary names). */
export function canon(s: string): string {
  return normalise(s).text;
}

export function tokenize(text: string): Tok[] {
  const toks: Tok[] = [];
  const re = /\d+(?:\.\d+)?|[a-z]+|\//g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const v = m[0];
    toks.push({ t: v, type: v === "/" ? "slash" : /\d/.test(v[0]) ? "num" : "word", s: m.index, e: m.index + v.length });
  }
  return toks;
}

/** Exact substring of the ORIGINAL input for a range of the normalised text. */
export function quoteRange(n: Norm, s: number, eExclusive: number): string {
  return n.original.slice(n.starts[s], n.ends[eExclusive - 1] + 1);
}

export function quoteToks(n: Norm, toks: Tok[], a: number, b: number): string {
  return quoteRange(n, toks[a].s, toks[b].e);
}
