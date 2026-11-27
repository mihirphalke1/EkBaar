# Wispr Flow integration (app only)

Wispr Flow is the sponsor. EkBaar uses the Wispr Flow app, the way an ASHA or ANM would use it on her own device. EkBaar has no Wispr server route, no Wispr key and no audio upload.

| Path | Where | How | Needs |
|---|---|---|---|
| A. Wispr Flow app dictation | ASHA phone (Android floating bubble), ANM laptop (Mac/Windows desktop app) | The Flow app types into EkBaar's Bolo `<textarea>` and the ANM remark `<textarea>` like a keyboard | Flow installed; internet |
| B. EkBaar mic button | The in-app mic on the Bolo box | Browser Web Speech API (`hi-IN`, `mr-IN`) puts the words into the Bolo box | HTTPS on a phone; a browser that supports it |
| C. Typing | Any text box | Keyboard | none |

All three paths end in the SAME Bolo textarea and the SAME `parse()`.

## Path A: Wispr Flow app
- The Bolo box and the ANM remark box stay plain native `<textarea>` elements (no custom editor, no contenteditable), so the Flow bubble and the desktop app can type into them.
- Parse on the `input` event after a short pause: debounce about 800 ms after the last input, plus the explicit "Samjho" button. Never auto-save; parsing only opens the confirm cards.
- Hint text under the Bolo box: "Wispr Flow se boliye: bubble dabaiye aur boliye". The ANM remark box hint: "Wispr Flow se dictate karein".
- Flow needs internet. Typing always works.

## Path B: our mic (browser Web Speech API only)
- `lib/speech.ts` `listen(lang)`: `SpeechRecognition` / `webkitSpeechRecognition` with `hi-IN` or `mr-IN` from the language toggle, `interimResults: true`, `continuous: false`, started from a tap. Interim text shows in the textarea; the final text feeds the same debounced `parse()`.
- If speech recognition is not supported, or mic permission is denied, show a friendly message instead of an error: "Mic is phone par nahi chalta. Wispr Flow bubble se boliye ya keyboard se likhiye."
- `speak(text, lang)` uses `speechSynthesis` for the read-back, choosing a `hi-IN` or `mr-IN` voice, and is a safe no-op when unsupported.

## Keys
- `GEMINI_API_KEY` is the only optional key. `docker compose up` works with no `.env` and no keys.
- Server routes: `/api/extract` (Gemini with rule fallback) and `/api/sync` (demo acknowledgement). Nothing else.

## Privacy
- Demo uses synthetic data only. The README and deck say that real deployment needs a data agreement and DPDP-compliant terms for every dictation and AI service used.

## Tests
- Unit: debounce fires `parse()` once after a burst of input events.
- E2E: typing into the Bolo box (as Flow would) and pausing opens the confirm cards; with the Web Speech API absent, tapping the mic shows the friendly message.
- Manual (Mihir): speak the golden sentence through the Wispr Flow bubble into the Bolo box on the phone, and dictate an ANM remark with the desktop app; both parse or save normally.
