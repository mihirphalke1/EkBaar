"use client";
import { showToast } from "@/components/toast";
import { t, type Lang } from "@/lib/i18n";
import { speak, type SpeakResult } from "@/lib/speech";

/** speak() plus one short kind note when the phone has no Hindi/Marathi voice (never an English voice). */
export async function speakOrNote(text: string, lang: Lang): Promise<SpeakResult> {
  const r = await speak(text, lang);
  if (!r.ok && r.reason === "no-voice") showToast({ title: t(lang, "voice.none"), ms: 8000 });
  return r;
}
