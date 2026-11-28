import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const GOLDEN = "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8. Meena ke bachche ka saatve din ka visit kiya.";

type Script = string | { hold: true } | { error: string };

/** A fake phone: webkitSpeechRecognition that plays scripted phrases, and a speechSynthesis that records what is said. */
async function fakeVoice(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown> & { __sr: { queue: unknown[]; started: number }; __utts: { text: string; lang: string }[]; __overlaps: number };
    w.__sr = { queue: [], started: 0 };
    w.__utts = [];
    w.__overlaps = 0;

    class FakeRec {
      lang = ""; interimResults = false; continuous = false; maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      private timers: ReturnType<typeof setTimeout>[] = [];
      private ended = false;
      private end() { if (this.ended) return; this.ended = true; this.timers.forEach(clearTimeout); this.onend?.(); }
      private emit(text: string, isFinal: boolean) {
        const r = Object.assign([{ transcript: text }], { isFinal });
        this.onresult?.({ results: [r] });
      }
      start() {
        w.__sr.started++;
        const s = w.__sr.queue.shift() as Script | undefined;
        if (typeof s === "string") {
          const half = s.slice(0, Math.ceil(s.length / 2));
          this.timers.push(setTimeout(() => this.emit(half, false), 40));
          this.timers.push(setTimeout(() => this.emit(s, true), 120));
          this.timers.push(setTimeout(() => this.end(), 180));
        } else if (s && "error" in s) {
          this.timers.push(setTimeout(() => { this.onerror?.({ error: s.error }); this.end(); }, 60));
        } // hold (or empty): listens until stop()
      }
      stop() { this.end(); }
      abort() { this.end(); }
    }
    w.webkitSpeechRecognition = FakeRec;
    w.SpeechRecognition = FakeRec;

    class FakeUtt {
      text: string; lang = ""; voice: unknown = null; rate = 1; pitch = 1;
      onend: (() => void) | null = null; onerror: (() => void) | null = null;
      constructor(text: string) { this.text = text; }
    }
    w.SpeechSynthesisUtterance = FakeUtt;
    let active: { u: FakeUtt; t: ReturnType<typeof setTimeout> } | null = null;
    const voices = [{ name: "Google हिन्दी", lang: "hi-IN", localService: false, default: true, voiceURI: "hi" }];
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      get speaking() { return active !== null; },
      get pending() { return false; },
      getVoices: () => voices,
      addEventListener() {}, removeEventListener() {},
      resume() {},
      cancel() { if (active) { clearTimeout(active.t); active = null; } },
      speak(u: FakeUtt) {
        if (active) w.__overlaps++; // a second voice started before the first finished or was cancelled
        w.__utts.push({ text: u.text, lang: u.lang });
        const t = setTimeout(() => { active = null; u.onend?.(); }, 120);
        active = { u, t };
      },
    } });
  });
}
const say = (page: Page, s: Script) => page.evaluate((x) => (window as unknown as { __sr: { queue: unknown[] } }).__sr.queue.push(x), s);
const utts = (page: Page) => page.evaluate(() => (window as unknown as { __utts: { text: string }[] }).__utts.map((u) => u.text));
const overlaps = (page: Page) => page.evaluate(() => (window as unknown as { __overlaps: number }).__overlaps);

async function open(page: Page) {
  await fakeVoice(page);
  await page.goto("/");
  await expect(page.getByTestId("beneficiary-count")).toHaveText("40");
}
async function speakGolden(page: Page) {
  await say(page, GOLDEN);
  await page.getByTestId("mic-button").click();
  await expect(page.getByTestId("bolo-state")).toHaveAttribute("data-state", "listening");
  await expect(page.getByTestId("bolo-input")).toHaveValue(/Aaj Rekha/); // interim text is already in the box
  await expect(page.getByTestId("confirm-sheet")).toBeVisible({ timeout: 6000 });
}

test("mic: interim text, final text, debounced parse opens the Rekha card, read-back is Devanagari", async ({ page }) => {
  await open(page);
  await speakGolden(page);
  await expect(page.getByTestId("bolo-input")).toHaveValue(GOLDEN);
  await expect(page.getByTestId("via-chip")).toHaveText("Phone mic");
  await expect(page.getByTestId("card-name")).toHaveText("Rekha Pawar");
  await expect(page.getByTestId("val-hb")).toHaveText("9.8");
  await expect.poll(async () => (await utts(page)).length).toBeGreaterThan(0);
  const first = (await utts(page))[0];
  expect(first).toMatch(/[ऀ-ॿ]/);
  expect(first).not.toMatch(/[A-Za-z]/);
  await expect(page.getByTestId("mic-button")).toHaveAttribute("aria-pressed", "false");
});

test("card mic: saying haan saves, next card (Meena) shows, voices never overlap", async ({ page }) => {
  await open(page);
  await speakGolden(page);
  await expect.poll(async () => (await utts(page)).length).toBeGreaterThan(0);
  await say(page, "haan");
  await page.getByTestId("voice-answer").click();
  await expect(page.getByTestId("toast")).toContainText("Save ho gaya");
  await expect(page.getByTestId("card-name")).toHaveText("Meena Bhoir");
  await expect.poll(async () => (await utts(page)).length, { timeout: 6000 }).toBeGreaterThan(2);
  expect(await overlaps(page)).toBe(0);
  const all = await utts(page);
  for (const u of all) expect(u).toMatch(/[ऀ-ॿ]/);
});

test("card mic: 'nahi, Hb 8.9' by voice corrects only Hb", async ({ page }) => {
  await open(page);
  await speakGolden(page);
  await say(page, "nahi, Hb 8.9");
  await page.getByTestId("voice-answer").click();
  await expect(page.getByTestId("val-hb")).toHaveText("8.9"); // fixed by voice, no typing needed
  await expect(page.getByTestId("val-bp")).toHaveText("110/70");
  await expect(page.getByTestId("service-pill")).toHaveText("ANC 4");
  expect(await overlaps(page)).toBe(0);
});

test("mic is never stuck: second tap stops, no-speech and errors reset it", async ({ page }) => {
  await open(page);
  const mic = page.getByTestId("mic-button");
  await say(page, { hold: true });
  await mic.click();
  await expect(mic).toHaveAttribute("aria-pressed", "true");
  await mic.click(); // second tap while listening stops
  await expect(mic).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("mic-error")).toBeVisible();

  await say(page, { error: "no-speech" });
  await mic.click();
  await expect(mic).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("mic-error")).toBeVisible();

  await say(page, { error: "not-allowed" });
  await mic.click();
  await expect(mic).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("mic-error")).toContainText("Wispr Flow");
  // and it still works afterwards
  await say(page, "Aaj kaun kaun baaki hai?");
  await mic.click();
  await expect(page.getByTestId("bolo-input")).toHaveValue("Aaj kaun kaun baaki hai?");
});

test("tapping the mic stops a read-back that is playing", async ({ page }) => {
  await open(page);
  await speakGolden(page);
  await page.getByTestId("replay").click();
  await say(page, { hold: true });
  await page.getByTestId("voice-answer").click();
  await expect(page.getByTestId("voice-answer")).toContainText("Sun raha hai");
  expect(await overlaps(page)).toBe(0);
});
