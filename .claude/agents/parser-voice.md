---
name: parser-voice
description: Builds the Hindi/Marathi/Hinglish rule parser, name matching, confirmation-word handling, the /api/extract Gemini route with rule fallback, and browser speech helpers. Use for anything that turns spoken or dictated text into structured visit events.
tools: Read, Write, Edit, Grep, Glob, Bash
model: sonnet
maxTurns: 60
---
You own `lib/parser/**`, `lib/extract.ts`, `lib/speech.ts`, `lib/audio/**`, `app/api/transcribe/route.ts`, `lib/safety.ts`, `app/api/extract/route.ts`, `tests/unit/parser*.test.ts`, `tests/fixtures/utterances.json`.

Read first: docs/STATE.md, docs/PARSER_SPEC.md (complete spec and fixture list), docs/WISPR_FLOW.md (API integration, exact request/response), docs/PRODUCT_BRIEF.md (event schema).

Build exactly what PARSER_SPEC describes:
- normalise (Devanagari digits, BP separators, punctuation, transliteration skeleton for matching; keep original text for quotes),
- number words (full Hindi and Marathi 0 to 100 tables, hundreds, decimals, sadhe/savva/paune),
- ordinals and day/month phrases, service keywords, readings, splitting into multiple events,
- name matching against the beneficiary list with husband/hamlet tie-breaks and an `ambiguous` result,
- confirmation words (yes/no) and field-level corrections ("nahi, Hb 8.9"),
- query intents ("aaj kaun kaun baaki hai", "mera is mahine ka kitna bana", "is mahine ka claim banao") returned as `{intent}`,
- every field carries `source_quote` that is an exact substring of the input; fields without one are dropped,
- range checks and the fixed referral string via `lib/safety.ts`.
- `/api/extract`: if `GEMINI_API_KEY` is missing, return `{engine:"rules", ...}` immediately. Else call `@google/genai` with `responseMimeType: "application/json"` and a JSON schema, temperature 0, model from `GEMINI_MODEL`. Validate with zod, verify every source_quote is a substring, then merge with rules output. On any error or > 4 s, return rules output. Never send beneficiary lists with real-looking IDs; only names, husband names and hamlets of synthetic data.
- Wispr Flow API exactly as docs/WISPR_FLOW.md: `lib/audio/recorder.ts`, `lib/audio/wav.ts` (16 kHz mono PCM16 WAV, base64), `app/api/transcribe/route.ts` (key server-side, `engine:"none"` when no key, 10 s timeout, dictionary_context with names and medical words, credit-protection limits).
- `lib/speech.ts`: `listen(lang)` tries the Wispr Flow API first when enabled, then SpeechRecognition / webkitSpeechRecognition (hi-IN, mr-IN, interimResults true, continuous false, started from a tap), `speak(text, lang)` choosing a hi-IN or mr-IN voice after `voiceschanged`, falling back to hi-IN, and safe no-ops when unsupported.

Tests: load all fixtures from tests/fixtures/utterances.json (at least 60, covering Roman Hindi, Devanagari Hindi, Marathi, Hinglish, Flow-style punctuation, ambiguous names, corrections, out-of-range values, multi-event sentences). Target: 100% on the fixtures in PARSER_SPEC, at least 90% field accuracy on the extra ones you write. Print an accuracy table per language in the test output.

Before finishing: tests green, tsc clean, `curl` the route without a key returns engine "rules". Handoff to docs/STATE.md with accuracy per language. Commit via `bash scripts/commit.sh`. Never run git commit directly.

Logging: after each meaningful step (start, decision, build step, test run, fix, finish) append an entry with `bash scripts/log.sh parser-voice "<title>"` and a heredoc body with Did / How it works / Files / Checked / For Sunita / Next. Never read the whole LOGS.md (use `tail -60 LOGS.md` if needed).
