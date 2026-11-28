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
export type SpeakResult = { ok: true; voice: string; fallback?: boolean } | { ok: false; reason: "unsupported" | "empty" | "no-voice" | "cancelled" | "error" };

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

/** Language of the voice actually picked (a Marathi request may get a Hindi voice). */
export function voiceLangOf(v: SpeechSynthesisVoice): VoiceLang {
  const l = norm(v);
  return l.startsWith("mr") ? "mr" : l.startsWith("hi") ? "hi" : "en";
}

/**
 * Split into short sentences. Chrome stops long utterances after about 15 seconds, and short pieces
 * give natural pauses. Very long sentences are cut again at commas.
 */
export function splitForSpeech(text: string): string[] {
  const out: string[] = [];
  for (const sentence of text.match(/[^।.?!]+[।.?!]*/g) ?? []) {
    const s = sentence.trim();
    if (!s) continue;
    if (s.length <= 140) { out.push(s); continue; }
    let buf = "";
    for (const part of s.split(/(?<=,)\s*/)) {
      if (buf && (buf + " " + part).length > 140) { out.push(buf.trim()); buf = part; }
      else buf = buf ? `${buf} ${part}` : part;
    }
    if (buf.trim()) out.push(buf.trim());
  }
  return out;
}

/** Text, or a builder that gets the language to speak in (her chosen language). */
export type SpeakText = string | ((voiceLang: VoiceLang) => string);
export interface SpeakOptions {
  /** Wait for what is playing now instead of cutting it off (used for the next confirm card). */
  queue?: boolean;
  /** Called with this speech's id as soon as it is known, so the caller can cancel only its own speech. */
  onId?: (id: number) => void;
}

// One voice at a time. Every new (non-queued) speak and every stop bumps `gen`, so a call that was
// still waiting for the voice list can never start talking over newer speech.
let gen = 0;
let nextId = 1;
let current: { id: number; gen: number } | null = null;
const idGen = new Map<number, number>();
const cancelledIds = new Set<number>();
const live = new Set<SpeechSynthesisUtterance>(); // Chrome drops onend if the utterance is garbage collected
let chain: Promise<void> = Promise.resolve();
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function sayChunk(s: SpeechSynthesis, chunk: string, voice: SpeechSynthesisVoice, myGen: number, id: number): Promise<void> {
  return new Promise((resolve) => {
    if (myGen !== gen || cancelledIds.has(id)) return resolve();
    const u = new SpeechSynthesisUtterance(chunk);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 1;
    u.pitch = 1;
    live.add(u);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      live.delete(u);
      clearTimeout(guard);
      resolve();
    };
    u.onend = finish;
    u.onerror = finish;
    // Some Android builds never fire onend; never let the queue hang.
    const guard = setTimeout(finish, 2000 + chunk.length * 110);
    try { s.resume?.(); } catch { /* ignore */ }
    s.speak(u);
  });
}

/**
 * Read text aloud, one voice at a time. A new call replaces what is playing (unless `queue`), and a
 * stale call never starts late. Never speaks with a voice of the wrong language: with no Hindi or
 * Marathi voice it returns {ok:false, reason:"no-voice"} so the UI can show a short note.
 */
export async function speak(text: SpeakText, lang: VoiceLang, opts: SpeakOptions = {}): Promise<SpeakResult> {
  const s = synth();
  if (!s || typeof (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance !== "function") return { ok: false, reason: "unsupported" };
  if (typeof text === "string" && !text.trim()) return { ok: false, reason: "empty" };
  const id = nextId++;
  opts.onId?.(id);
  const myGen = opts.queue ? gen : ++gen;
  idGen.set(id, myGen);
  let cutOff = false;
  if (!opts.queue) {
    cutOff = !!(s.speaking || s.pending);
    try { s.cancel(); } catch { /* ignore */ }
    chain = Promise.resolve();
  }
  try {
    const voices = await loadVoices(s);
    if (myGen !== gen || cancelledIds.has(id)) return { ok: false, reason: "cancelled" };
    const voice = pickVoice(voices, lang);
    if (!voice) return { ok: false, reason: "no-voice" };
    // Words always follow her chosen language. A Marathi screen with only a Hindi voice still hears
    // Marathi words (both are Devanagari, so the Hindi voice reads them well enough); the caller shows
    // a one-time note to download a Marathi voice.
    const vl = voiceLangOf(voice);
    const fallback = lang === "mr" && vl !== "mr";
    const said = typeof text === "function" ? text(lang) : text;
    const chunks = splitForSpeech(said);
    if (!chunks.length) return { ok: false, reason: "empty" };
    let started!: () => void;
    const startedP = new Promise<void>((r) => { started = r; });
    const run = async () => {
      if (myGen !== gen || cancelledIds.has(id)) { started(); return; }
      current = { id, gen: myGen };
      if (cutOff) await wait(80); // Chrome can swallow a speak() that comes right after cancel()
      for (let i = 0; i < chunks.length; i++) {
        const p = sayChunk(s, chunks[i], voice, myGen, id);
        if (i === 0) started();
        await p;
      }
      started();
      if (current?.id === id) current = null;
      idGen.delete(id);
      cancelledIds.delete(id);
    };
    chain = chain.then(run, run);
    await startedP;
    return { ok: true, voice: voice.name, fallback };
  } catch {
    return { ok: false, reason: "error" };
  }
}

/** Stop one speech by id (from onId), and only if nothing newer replaced it. */
export function cancelSpeech(id: number | null | undefined): void {
  if (!id) return;
  const g = idGen.get(id);
  if (g === undefined || g !== gen) return;
  cancelledIds.add(id);
  if (current?.id === id) {
    gen++;
    try { synth()?.cancel(); } catch { /* ignore */ }
    chain = Promise.resolve();
  }
}

export function stopSpeaking(): void {
  gen++;
  chain = Promise.resolve();
  try { synth()?.cancel(); } catch { /* ignore */ }
}
