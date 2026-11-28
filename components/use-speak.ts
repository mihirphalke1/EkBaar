"use client";
import { showToast } from "@/components/toast";
import { t, type Lang } from "@/lib/i18n";
import { speak, type SpeakOptions, type SpeakResult, type SpeakText } from "@/lib/speech";

let noted = false;

/**
 * speak() plus one short kind note (once per visit) when the phone has no Hindi/Marathi voice.
 * Pass a builder `(voiceLang) => text` so a Marathi screen on a phone with only a Hindi voice hears
 * Hindi words, not Marathi read in a Hindi accent.
 */
export async function speakOrNote(text: SpeakText, lang: Lang, opts?: SpeakOptions): Promise<SpeakResult> {
  const r = await speak(text, lang, opts);
  if (!r.ok && r.reason === "no-voice" && !noted) {
    noted = true;
    showToast({ title: t(lang, "voice.none"), ms: 8000 });
  }
  return r;
}
