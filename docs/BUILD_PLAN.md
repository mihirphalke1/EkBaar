# Build plan (27 to 30 Nov 2026)

Deadline: 30 Nov, 11:59 pm IST, single submission. Target: everything green by the night of 29 Nov; 30 Nov is for the video, deploy and buffer. Claude Pro: one subagent at a time; run /handoff before limits; resume with /resume.

Golden path (the e2e test and the demo): open `/` with no key, insert the golden sentence into the Bolo box, parse (rules), confirm Rekha Pawar ANC 4 (BP 110/70, Hb 9.8) and Meena Bhoir newborn day 7, see ANC register row and HBNC tracker at 2 of 6, open Paisa, confirm Ravi Wagh TB completion from "earned but not claimed", attach a proof photo to Rekha's line, see totals 2,300 / 850 approved / 1,450 pending (RULEBOOK demo scenario), switch to ANM, see the source quote "Hb 9.8", approve a line, open /print/claim.

## Phase 1: Foundation (scaffold-release)
Tasks: Next.js app, shadcn init, tokens stub, root layout with `data-app="ekbaar"`, Dexie schema, seed JSON per SEED_SPEC with relative dates, seed loader + reset, PWA manifest + simple service worker, Dockerfile, docker-compose.yml, `.env.example`, `/api/extract` stub returning `{engine:"rules", kind:"empty"}`, `/api/transcribe` stub returning `{engine:"none",reason:"key_not_set"}`, `/api/sync` stub, Vitest + Playwright config with one smoke test, extend scripts/verify.sh only if needed.
Acceptance: `bash scripts/verify.sh` prints VERIFY_OK with no .env; home page shows the EkBaar shell and seeded beneficiary count.
**MIHIR CHECK C1**: open http://localhost:3000, then push: `git push -u origin main`.

## Phase 2: Rules engine (rules-engine)
Tasks: everything in RULEBOOK.md as pure functions with tests, including the demo scenario numbers.
Acceptance: all rules tests green; `monthSummary` reproduces 1,000 / 850 / 150 before demo and 2,300 / 850 / 1,450 after.

## Phase 3: Parser and extraction (parser-voice)
Tasks: full PARSER_SPEC, fixtures (copy docs/fixtures/utterances.json to tests/fixtures and extend to 60+), Wispr Flow API layer per docs/WISPR_FLOW.md (recorder, WAV encoder, `/api/transcribe`), `/api/extract` with Gemini + fallback, `lib/extract.ts` client with 4 s timeout, `lib/speech.ts`, `lib/safety.ts`.
Acceptance: 100% on core fixtures, >= 90% field accuracy overall printed per language; curl without keys returns engine "rules" (extract) and "none" (transcribe); with keys in .env, extract returns "gemini" and a recorded WAV of the golden sentence returns engine "wispr" with sensible text (log the transcript and latency in LOGS.md).

## Phase 4: ASHA experience (ui-asha)
Tasks: tokens and fonts, app shell (header, bottom nav, sync badge, language toggle, role switch placeholder), Aaj screen (money meter, Bolo card with Flow hint, mic with waveform, Try chips, confirm sheet with source-quote highlight, read-back, voice/tap yes-no, corrections, ambiguous/unknown, safety banners, toast + undo + "+₹" chip), Aaj ke kaam list, Register tabs with HBNC/HBYC steppers, first-run coach card, i18n hi/mr complete for these screens.
Acceptance: golden path up to the HBNC tracker passes in Playwright at 390x844; UI_SPEC checklist items for these screens pass; screenshots saved.
**MIHIR CHECK C2**: open on your laptop and phone (`npm run dev`, or the Vercel preview), try one sentence with Wispr Flow, and give any UI feedback in one message. Type `continue` when done.

## Phase 5: Money, ANM and reports (ui-asha for /claim, then ui-anm-reports)
Tasks: Paisa screen (earned-but-not-claimed, missing proof with camera capture, lines, send to ANM, voice summary), ANM dashboard, print views per REPORTS_SPEC, /about page.
Acceptance: full golden path green in Playwright against `npm run dev` and against Docker via verify.sh; print views render.

## Phase 6: Hardening and polish (qa-verifier, then owners fix)
Tasks: QA full pass (QA_REPORT.md), fix all P0/P1, offline test, i18n completeness, performance (no heavy libs on ASHA screens, lazy-load ANM), accessibility pass, empty and error states, Reset demo data, `?demoToday=` for recording.
Acceptance: verify.sh VERIFY_OK; QA_REPORT shows no P0/P1.

## Phase 7: README, deck, demo script (docs-readme, deck-writer)
Tasks: README per README_SPEC with screenshots; deck per DECK_SPEC exported to deck/EkBaar_Deck.pdf (5 pages, text extractable); finalise DEMO_SCRIPT.md with exact on-screen steps and timings; DEPLOY.md verified against the real config.
Acceptance: `pdftotext` shows all deck text and references; README links resolve.
**MIHIR CHECK C3**: read README intro and the deck; optionally re-dictate the README "problem" paragraph with Wispr Flow (sponsor requirement says use Flow for submissions). Type `continue`.

## Phase 8: Release (/ship)
Tasks: qa-verifier final pass, `bash scripts/final-check.sh` ALL CHECKS PASSED, release commit, print Mihir's manual steps from SUBMISSION_CHECKLIST.md.

## Suggested calendar
- 27 Nov evening: Phase 1 (and start 2).
- 28 Nov: Phases 2, 3, start 4.
- 29 Nov: Phases 4, 5, 6. Night: Phase 7, record the video.
- 30 Nov by 6 pm IST: Phase 8, deploy, upload video, submit.
