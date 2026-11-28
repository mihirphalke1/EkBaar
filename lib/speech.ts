/**
 * Browser voice helpers. listen() uses ONLY the Web Speech API (SpeechRecognition or
 * webkitSpeechRecognition). No audio ever leaves the page through our code. When the API is
 * missing or the mic is blocked, the caller gets a typed reason and a friendly message that points
 * to the Wispr Flow bubble or typing.
 */

export type SpeechLang = "hi" | "mr";
export type ListenFailure = "unsupported" | "denied" | "no-speech" | "network" | "aborted" | "error";

export const LOCALE: Record<SpeechLang, string> = { hi: "hi-IN", mr: "mr-IN" };

export const FRIENDLY_MIC_MESSAGE: Record<SpeechLang, string> = {
  hi: "Mic is phone par nahi chalta. Wispr Flow bubble se boliye ya keyboard se likhiye.",
  mr: "या फोनवर माइक चालत नाही. Wispr Flow बबलने बोला किंवा कीबोर्डने लिहा.",
};

export type ListenResult =
  | { ok: true; text: string }
  | { ok: false; reason: ListenFailure; message: string };

export interface ListenHandle {
  /** Resolves once with the final text or a typed failure. Never rejects. */
  result: Promise<ListenResult>;
  stop(): void;
}

interface RecEvent {
  error?: string;
  results: ArrayLike<{ isFinal: boolean; 0?: { transcript?: string } }>;
}

interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives?: number;
  onresult: ((e: RecEvent) => void) | null;
  onerror: ((e: RecEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort?(): void;
}

function recognitionCtor(): (new () => RecognitionLike) | null {
  const w = globalThis as unknown as Record<string, unknown>;
  return ((w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => RecognitionLike) | undefined) ?? null;
}

export function isListenSupported(): boolean {
  return recognitionCtor() !== null;
}

function failure(reason: ListenFailure, lang: SpeechLang): ListenResult {
  return { ok: false, reason, message: FRIENDLY_MIC_MESSAGE[lang] };
}

/**
 * Start listening. Call it from a tap (browsers require a user gesture). onText receives interim
 * and final text so the Bolo box can show it while she speaks; the same debounced parse() runs on it.
 */
export function listen(lang: SpeechLang, onText?: (text: string, isFinal: boolean) => void): ListenHandle {
  const Ctor = recognitionCtor();
  if (!Ctor) return { result: Promise.resolve(failure("unsupported", lang)), stop() {} };
  let rec: RecognitionLike;
  try {
    rec = new Ctor();
  } catch {
    return { result: Promise.resolve(failure("unsupported", lang)), stop() {} };
  }
  rec.lang = LOCALE[lang];
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;

  let finalText = "";
  let lastText = "";
  let failed: ListenFailure | null = null;
  const result = new Promise<ListenResult>((resolve) => {
    rec.onresult = (e: RecEvent) => {
      let text = "";
      let isFinal = false;
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i][0]?.transcript ?? "";
        if (e.results[i].isFinal) isFinal = true;
      }
      lastText = text.trim();
      if (isFinal) finalText = lastText;
      onText?.(lastText, isFinal);
    };
    rec.onerror = (e: RecEvent) => {
      const code = String(e?.error ?? "");
      failed = code === "not-allowed" || code === "service-not-allowed" ? "denied"
        : code === "no-speech" ? "no-speech"
        : code === "network" ? "network"
        : code === "aborted" ? "aborted"
        : "error";
    };
    rec.onend = () => {
      if (failed) resolve(failure(failed, lang));
      else {
        const text = finalText || lastText;
        resolve(text ? { ok: true, text } : failure("no-speech", lang));
      }
    };
    try {
      rec.start();
    } catch {
      resolve(failure("error", lang));
    }
  });
  return { result, stop: () => { try { rec.stop(); } catch { /* already stopped */ } } };
}

// ---- speech synthesis -------------------------------------------------------------

function synth(): SpeechSynthesis | null {
  const w = globalThis as unknown as { speechSynthesis?: SpeechSynthesis };
  return w.speechSynthesis ?? null;
}

export function isSpeakSupported(): boolean {
  return synth() !== null && typeof (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance === "function";
}

export type VoiceLang = SpeechLang | "en";
export type SpeakResult = { ok: true; voice: string } | { ok: false; reason: "unsupported" | "empty" | "no-voice" | "error" };

let cachedVoices: SpeechSynthesisVoice[] = [];

/** Android Chrome can report an empty list for a while: listen to voiceschanged and also poll. */
function loadVoices(s: SpeechSynthesis, waitMs = 3000): Promise<SpeechSynthesisVoice[]> {
  const now = s.getVoices();
  if (now.length) { cachedVoices = now; return Promise.resolve(now); }
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      s.removeEventListener?.("voiceschanged", check);
      clearInterval(poll);
      clearTimeout(stop);
      const v = s.getVoices();
      if (v.length) cachedVoices = v;
      resolve(v.length ? v : cachedVoices);
    };
    const check = () => { if (s.getVoices().length) finish(); };
    s.addEventListener?.("voiceschanged", check);
    const poll = setInterval(check, 250);
    const stop = setTimeout(finish, waitMs);
  });
}

const norm = (v: SpeechSynthesisVoice) => (v.lang ?? "").replace("_", "-").toLowerCase();

function quality(v: SpeechSynthesisVoice): number {
  let q = 0;
  if (/google|natural|enhanced|premium/i.test(v.name ?? "")) q += 2;
  if (v.localService === false) q += 1;
  return q;
}

function best(list: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  let top: SpeechSynthesisVoice | null = null;
  for (const v of list) if (!top || quality(v) > quality(top)) top = v;
  return top;
}

/**
 * Pick a voice whose language matches: mr -> mr, then hi; hi -> hi; en -> en. Never returns a voice of
 * another language (an English voice reading Devanagari sounds wrong). Among matches prefer
 * Google / Natural / Enhanced / network voices. Null when nothing matches.
 */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: VoiceLang): SpeechSynthesisVoice | null {
  const prefixes = lang === "mr" ? ["mr", "hi"] : [lang];
  for (const p of prefixes) {
    const group = voices.filter((v) => norm(v) === p || norm(v).startsWith(p + "-"));
    const exact = group.filter((v) => norm(v) === `${p}-in`);
    const pick = best(exact.length ? exact : group);
    if (pick) return pick;
  }
  return null;
}

/**
 * Read text aloud. Never speaks with a voice of the wrong language: with no Hindi/Marathi voice it
 * returns {ok:false, reason:"no-voice"} so the UI can show a short note. Safe no-op when unsupported.
 */
export async function speak(text: string, lang: VoiceLang): Promise<SpeakResult> {
  const s = synth();
  if (!s || typeof (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance !== "function") return { ok: false, reason: "unsupported" };
  if (!text.trim()) return { ok: false, reason: "empty" };
  try {
    const voices = await loadVoices(s);
    const voice = pickVoice(voices, lang);
    if (!voice) return { ok: false, reason: "no-voice" };
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    s.cancel();
    s.speak(u);
    return { ok: true, voice: voice.name };
  } catch {
    return { ok: false, reason: "error" };
  }
}

export function stopSpeaking(): void {
  try { synth()?.cancel(); } catch { /* ignore */ }
}
