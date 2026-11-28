import { afterEach, describe, expect, it, vi } from "vitest";
import { FRIENDLY_MIC_MESSAGE, isListenSupported, listen, pickVoice, speak } from "@/lib/speech";

afterEach(() => { vi.unstubAllGlobals(); });

class FakeRec {
  static last: FakeRec;
  lang = ""; interimResults = false; continuous = true;
  onresult: (e: unknown) => void = () => {}; onerror: (e: unknown) => void = () => {}; onend: () => void = () => {};
  constructor() { FakeRec.last = this; }
  start() {}
  stop() { this.onend?.(); }
}

describe("listen()", () => {
  it("reports unsupported with the friendly message", async () => {
    expect(isListenSupported()).toBe(false);
    const r = await listen("hi").result;
    expect(r).toEqual({ ok: false, reason: "unsupported", message: FRIENDLY_MIC_MESSAGE.hi });
    expect(FRIENDLY_MIC_MESSAGE.hi).toContain("Wispr Flow");
  });
  it("reports denied when the mic is blocked", async () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRec);
    const h = listen("mr");
    FakeRec.last.onerror({ error: "not-allowed" });
    FakeRec.last.onend();
    const r = await h.result;
    expect(r).toMatchObject({ ok: false, reason: "denied" });
  });
  it("uses hi-IN / mr-IN, interim results, not continuous, and returns final text", async () => {
    vi.stubGlobal("SpeechRecognition", FakeRec);
    const seen: string[] = [];
    const h = listen("mr", (t) => seen.push(t));
    expect(FakeRec.last.lang).toBe("mr-IN");
    expect(FakeRec.last.interimResults).toBe(true);
    expect(FakeRec.last.continuous).toBe(false);
    FakeRec.last.onresult({ results: [Object.assign([{ transcript: "रेखा" }], { isFinal: false })] });
    FakeRec.last.onresult({ results: [Object.assign([{ transcript: "रेखा पवार" }], { isFinal: true })] });
    FakeRec.last.onend();
    expect(await h.result).toEqual({ ok: true, text: "रेखा पवार" });
    expect(seen).toEqual(["रेखा", "रेखा पवार"]);
  });
});

describe("speak()", () => {
  it("is a safe no-op when unsupported", async () => {
    expect(await speak("नमस्ते", "hi")).toEqual({ ok: false, reason: "unsupported" });
  });
  it("does not speak with an English voice: no-voice", async () => {
    const synth = { getVoices: () => [{ lang: "en-US", name: "Samantha" }], speak: vi.fn(), cancel: vi.fn(), addEventListener() {}, removeEventListener() {} };
    vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    expect(await speak("नमस्ते", "hi")).toEqual({ ok: false, reason: "no-voice" });
    expect(synth.speak).not.toHaveBeenCalled();
  });
  it("speaks with the Hindi voice at rate 0.9", async () => {
    const hi = { lang: "hi-IN", name: "Google हिन्दी" };
    const synth = { getVoices: () => [{ lang: "en-US", name: "Samantha" }, hi], speak: vi.fn(), cancel: vi.fn(), addEventListener() {}, removeEventListener() {} };
    vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    expect((await speak("नमस्ते", "hi")).ok).toBe(true);
    const u = synth.speak.mock.calls[0][0];
    expect(u.voice).toBe(hi);
    expect(u.lang).toBe("hi-IN");
    expect(u.rate).toBe(0.9);
  });
});

describe("pickVoice()", () => {
  const v = (lang: string, name = "x", localService = true) => ({ lang, name, localService } as SpeechSynthesisVoice);
  it("mr prefers mr-IN, falls back to hi, never en", () => {
    expect(pickVoice([v("en-US"), v("hi-IN"), v("mr-IN")], "mr")?.lang).toBe("mr-IN");
    expect(pickVoice([v("en-US"), v("hi-IN")], "mr")?.lang).toBe("hi-IN");
    expect(pickVoice([v("en-US"), v("en-IN")], "mr")).toBeNull();
    expect(pickVoice([v("en-US"), v("en-IN")], "hi")).toBeNull();
  });
  it("hi never uses a Marathi or English voice", () => {
    expect(pickVoice([v("mr-IN"), v("en-US")], "hi")).toBeNull();
  });
  it("prefers Google / Natural / network voices among matches", () => {
    const plain = v("hi-IN", "Lekha");
    const google = v("hi-IN", "Google हिन्दी", false);
    expect(pickVoice([plain, google], "hi")).toBe(google);
    expect(pickVoice([plain, v("hi-IN", "Microsoft Swara Online (Natural)")], "hi")?.name).toContain("Natural");
  });
  it("en picks an English voice", () => {
    expect(pickVoice([v("hi-IN"), v("en-IN")], "en")?.lang).toBe("en-IN");
  });
});
