import { hi, type Key } from "./hi";
import { mr } from "./mr";
import { en } from "./en";

export type Lang = "hi" | "mr" | "en";
export type { Key };
export const LANGS: Lang[] = ["hi", "mr", "en"];
const DICT: Record<Lang, Record<Key, string>> = { hi, mr, en };

/** Translate with {placeholder} substitution. Falls back to Hindi, then to the key itself. */
export function t(lang: Lang, key: Key, vars: Record<string, string | number> = {}): string {
  const s = DICT[lang]?.[key] ?? hi[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

/** Language used for speech: English falls back to Hindi (Hinglish read-back). */
export function speechLang(lang: Lang): "hi" | "mr" {
  return lang === "mr" ? "mr" : "hi";
}

export const inr = (n: number) => `₹${new Intl.NumberFormat("en-IN").format(n)}`;

import { shortDate } from "@/lib/rules";
/** "4 Dec" for Hindi and English (Roman months read the same everywhere), Devanagari months for Marathi. */
export const dateShort = (iso: string, lang: Lang) => shortDate(iso, lang === "mr" ? "mr" : "en");

/** Show a stored proof label (kept in English in the rules) in the ASHA's language. Unknown labels pass through. */
export function proofLabel(tr: (key: Key, vars?: Record<string, string | number>) => string, kind: string): string {
  const key = `proof.l.${kind}` as Key;
  return key in hi ? tr(key) : kind;
}
