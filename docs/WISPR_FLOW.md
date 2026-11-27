# Wispr Flow integration (two layers)

Wispr Flow is the sponsor. EkBaar uses it in two honest, visible ways:

| Layer | Where | How | Needs |
|---|---|---|---|
| A. Flow app dictation | ASHA phone (Android bubble), ANM laptop (Mac/Windows) | The Flow app types into EkBaar's Bolo `<textarea>` and the ANM remark `<textarea>` like a keyboard | Flow installed; internet |
| B. Flow API inside EkBaar | The in-app mic button | Browser records audio, our server route sends it to the Wispr Flow REST API with context (her beneficiary names, medical words), gets clean text back into the Bolo box | `WISPR_API_KEY` (Mihir has API credits); internet |
| Fallback | Mic when no key or offline | Browser Web Speech API (hi-IN / mr-IN), then typing | none |

All three paths end in the SAME Bolo textarea and the SAME `parse()`. The UI shows which engine produced the text: "Wispr Flow" / "Phone ki awaaz pehchaan" / "Typed".

## Layer B: API facts (from https://api-docs.wisprflow.ai, Nov 2026)
- Access: exclusive; keys are created at https://platform.wisprflow.ai under API Keys. Billing is by usage tokens; there are no dashboard limits, so the app must limit itself.
- Endpoint (REST, API-key auth): `POST https://platform-api.wisprflow.ai/api/v1/dash/api`
- Header: `Authorization: Bearer <WISPR_API_KEY>`, `Content-Type: application/json` (bearer scheme per the OpenAPI spec; if the server rejects it, check https://api-docs.wisprflow.ai/rest_api_transcribe.md and https://api-docs.wisprflow.ai/openAPI/rest_api_v2.yaml and log the fix in LOGS.md).
- Body:
  ```json
  {
    "audio": "<base64 of 16 kHz mono PCM16 WAV>",
    "language": ["hi"],
    "context": {
      "app": { "name": "EkBaar", "type": "other" },
      "dictionary_context": ["ANC", "HBNC", "HBYC", "Hb", "BP", "Penta", "MR", "BCG", "Nikshay", "PPIUCD", "MCP card", "Rekha Pawar", "Ganesh", "Patilpada", "..."],
      "user_first_name": "Sunita",
      "user_last_name": "Patil",
      "textbox_contents": { "before_text": "<current Bolo text>", "selected_text": "", "after_text": "" }
    }
  }
  ```
  `language`: `["hi"]` for Hindi mode, `["mr"]` for Marathi mode (ISO 639-1). Omitting it autodetects but is less accurate. Audio limit 25 MB or 6 minutes; EkBaar caps recordings at 60 s.
- Response 200: `{ "id", "text", "detected_language", "total_time", "generated_tokens" }`. Errors: 400, 401, 413, 500 with `detail`.
- Optional later: warm-up endpoint and WebSocket streaming (https://api-docs.wisprflow.ai/warm_up_api.md, /websocket_api.md) to cut latency. Not needed for the prototype.

## Implementation (owner: parser-voice)
- `lib/audio/recorder.ts`: `getUserMedia({audio:{channelCount:1, noiseSuppression:true, echoCancellation:true}})`, capture Float32 frames with an AudioWorklet (ScriptProcessor fallback), expose a level meter for the waveform UI, stop on tap or after 60 s or 2.5 s of silence.
- `lib/audio/wav.ts`: downsample to 16,000 Hz (linear interpolation is fine), convert to PCM16, write a 44-byte WAV header, return base64. Unit-test the header and sample rate.
- `app/api/transcribe/route.ts` (Node runtime): if `WISPR_API_KEY` missing, return `200 {"engine":"none","reason":"key_not_set"}` so the client falls back to browser speech without an error. Else build the body above (dictionary_context = vocabulary list + names, husband names and hamlets from the request, max 200 items), call Wispr with a 10 s timeout, return `{engine:"wispr", text, detectedLanguage, ms}`. On any error return `{engine:"none", reason}`. Never log audio or full text on the server; log only status, ms and token count.
- Client (`lib/speech.ts` `listen()`): if `/api/transcribe` is available (a cached `GET /api/transcribe` returns `{enabled:true}`), record with the recorder and post; else use Web Speech API; else show "Mic is phone par nahi chalta. Wispr Flow bubble ya keyboard se likhiye."
- Self-imposed limits: max 60 s per clip, max 1 request in flight, debounce double taps, and a simple per-browser daily cap (200 clips) stored in localStorage, to protect Mihir's credits.
- Server key only: `WISPR_API_KEY` is never exposed to the browser (no `NEXT_PUBLIC_`). Client-side JWT auth exists in the API but is not used in the prototype.
- Privacy: demo uses synthetic data only. The README and deck say that real deployment needs a data agreement with Wispr and DPDP-compliant terms.

## Tests
- Unit: wav encoder header bytes, 16 kHz output length, base64 round trip.
- Route: without key returns `engine:"none"`; with a mocked fetch returns `engine:"wispr"` and passes `language` and `dictionary_context`.
- E2E: with no key, the mic button falls back gracefully (mock Web Speech API absent -> message shown).
- Manual (Mihir, with key): speak the golden sentence through the in-app mic on the Vercel HTTPS link; the Bolo box fills and the engine chip says "Wispr Flow".
