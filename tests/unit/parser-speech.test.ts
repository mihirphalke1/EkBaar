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
    expect(await speak("namaste", "hi")).toBe(false);
  });
  it("prefers mr-IN, falls back to hi-IN", () => {
    const v = (lang: string) => ({ lang } as SpeechSynthesisVoice);
    expect(pickVoice([v("en-US"), v("hi-IN"), v("mr-IN")], "mr")?.lang).toBe("mr-IN");
    expect(pickVoice([v("en-US"), v("hi-IN")], "mr")?.lang).toBe("hi-IN");
    expect(pickVoice([v("en-US")], "hi")).toBeNull();
  });
});
