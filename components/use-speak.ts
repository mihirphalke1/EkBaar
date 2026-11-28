"use client";
import { showToast } from "@/components/toast";
import { t, type Lang } from "@/lib/i18n";
import { speak, type SpeakOptions, type SpeakResult, type SpeakText } from "@/lib/speech";

let noted = false;
let notedMr = false;

/**
 * speak() plus one short kind note (once per visit) when the phone has no Hindi/Marathi voice.
 * Marathi words are always spoken in Marathi; with no Marathi voice the Hindi voice reads them and a
 * one-time note says how to add a Marathi voice.
 */
export async function speakOrNote(text: SpeakText, lang: Lang, opts?: SpeakOptions): Promise<SpeakResult> {
  const r = await speak(text, lang, opts);
  if (!r.ok && r.reason === "no-voice" && !noted) {
    noted = true;
    showToast({ title: t(lang, "voice.none"), ms: 8000 });
  }
  if (r.ok && r.fallback && !notedMr) {
    notedMr = true;
    showToast({ title: t(lang, "voice.noMarathi"), ms: 8000 });
  }
  return r;
}
