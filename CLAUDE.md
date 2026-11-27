# EkBaar: project rules for Claude Code

## Mission
EkBaar ("say it once") is a voice-first web app for ASHA workers in Maharashtra. An ASHA speaks a home visit once in Hindi, Marathi or Hinglish. EkBaar turns it into structured visits, reads them back for confirmation, fills every register the visit belongs to, and builds her monthly incentive claim with missing-proof and earned-but-unclaimed alerts. Her ANM verifies claims on a dashboard. This is a Round 2 entry for the Scaler x Wispr Flow "India Runs on Voice" hackathon (Healthcare track). Submission closes 30 Nov 2026, 11:59 pm IST. Aim to be submission-ready by the night of 29 Nov.

You are the build team. The human (Mihir) is the owner. The main session acts as Project Manager (PM) and delegates to the subagents in `.claude/agents/`, one at a time.

## Non-negotiables (a build that breaks any of these fails the hackathon)
1. `docker compose up` starts the app with ONE command, with NO `.env` file and NO API keys, on port 3000 declared in `docker-compose.yml`. Port 3000 must show EkBaar, not a default page. The root `<html>` or `<body>` carries `data-app="ekbaar"`.
2. No secret is ever needed to see the main screen. Keyed features show "AI key not set, using offline parser" and still work through the rule parser.
3. The AI never computes money, eligibility, or medical meaning. Money comes only from `lib/rules`. Every AI-extracted field must have a `source_quote` that is an exact substring of the utterance, or it is dropped.
4. Range checks in code: Hb 3 to 20, systolic BP 60 to 250, diastolic 30 to 150, newborn weight 0.8 to 6 kg. Out of range forces a re-check.
5. Hb below 7 shows ONLY the fixed referral text from `lib/safety.ts`. No diagnosis, no treatment advice, no words "anaemia", "diagnosis", "treatment" in generated output.
6. No Aadhaar, bank account or phone numbers of beneficiaries anywhere. Synthetic demo data only. Every printout says "EkBaar prototype. Not an official government format."
7. Git authorship: Mihir is the sole author of every commit. NEVER run `git commit`, `git push`, `git config` or `git reset` directly. To commit, run `bash scripts/commit.sh "<message>"`. Never write "Co-Authored-By", "Generated with Claude Code", or any mention of Claude/AI tools in commit messages, code comments, README or deck.
8. Wispr Flow is used in two real ways (see docs/WISPR_FLOW.md): (A) the Flow app's dictation types into the native `<textarea>` "Bolo" box and the ANM remark box; (B) the in-app mic sends audio to the Wispr Flow REST API through `/api/transcribe` when `WISPR_API_KEY` is set. Without the key the mic falls back to the browser Web Speech API, then typing. Every path feeds the same `parse()`. The key stays server-side; protect Mihir's credits (60 s cap, one request at a time, daily cap).
9. Light theme only. UI must look like a finished product an ASHA could use today, not a template. Every ASHA screen must pass the Sunita test in docs/DESIGN_FOR_SUNITA.md; when two options are close, pick the one that is simpler and kinder for a tired ASHA on a basic phone.
10. Write real code. No copying a starter template beyond `create-next-app`. The repo must clearly contain far more than 300 lines of our own code.

## Stack (do not add more without a reason written in docs/STATE.md)
Next.js (App Router, TypeScript, `output: "standalone"`), React, Tailwind CSS, shadcn/ui CLI, at most two Aceternity UI components, lucide-react icons, Dexie (IndexedDB) for all app data, zod, `@google/genai` (server route only), Wispr Flow REST API via plain `fetch` (server route only), Vitest, Playwright. Node 22 alpine in Docker. Fonts via `next/font`: Mukta or Noto Sans Devanagari (one family for Latin and Devanagari).

Data lives in the browser (Dexie), seeded on first load. The server is stateless: `/api/transcribe` (Wispr Flow API proxy), `/api/extract` (Gemini proxy with rule fallback) and `/api/sync` (demo acknowledgement). This keeps Docker, Vercel and Render behaviour identical.

## Commands
- `npm run dev` (local), `npm run build`, `npm test` (Vitest), `npm run e2e` (Playwright)
- `npx tsc --noEmit`
- `docker compose up --build -d`, `docker compose down`
- `bash scripts/verify.sh` must print `VERIFY_OK` before any phase is called done
- `bash scripts/commit.sh "<message>"` to commit (only at the end of a task, after verify passes)

## Architecture map
- `app/` routes: `/` (ASHA Today), `/registers`, `/claim`, `/anm`, `/print/[view]`, `/about`, `app/api/transcribe`, `app/api/extract`, `app/api/sync`, `app/manifest.ts`
- `components/` UI pieces (bolo-box, mic-button, confirm-card, hbnc-tracker, register-table, claim-line, money-meter, lang-toggle, role-switch, sync-badge)
- `lib/parser/` rule parser (numbers, ordinals, services, names, split, normalise) and `lib/extract.ts` (client: call API, timeout 4 s, fall back to rules)
- `lib/rules/` incentive catalog + claim builder (pure functions, fully tested)
- `lib/db.ts` Dexie schema, `lib/seed.ts`, `public/seed/*.json`
- `lib/i18n/{hi,mr,en}.ts` all user-facing strings
- `lib/audio/` recorder (16 kHz mono capture, level meter) and WAV/base64 encoder for the Wispr Flow API
- `lib/speech.ts` listen() chooses Wispr Flow API, then browser SpeechRecognition; speak() uses speechSynthesis
- `lib/safety.ts` range checks and fixed referral strings
- `tests/unit`, `tests/e2e`, `tests/fixtures/utterances.json`
- `deck/` 5-slide HTML deck and exported `deck/EkBaar_Deck.pdf`

## Specs (read the one you need, when you need it)
- Product and flows: @docs/PRODUCT_BRIEF.md
- Phases, tasks, definition of done: @docs/BUILD_PLAN.md
- Money rules: @docs/RULEBOOK.md
- Parser and fixtures: @docs/PARSER_SPEC.md
- Wispr Flow integration: @docs/WISPR_FLOW.md
- Designing for the real user: @docs/DESIGN_FOR_SUNITA.md
- Round 1 texts and research background: docs/ROUND1_SUBMISSION.md, docs/RESEARCH_NOTES.md
- UI, design system, copy: @docs/UI_SPEC.md
- Printable registers and claim: @docs/REPORTS_SPEC.md
- Seed data: @docs/SEED_SPEC.md
- README, deck, demo: @docs/README_SPEC.md, @docs/DECK_SPEC.md, @docs/DEMO_SCRIPT.md
- Deployment: @docs/DEPLOY.md
- Final checks: @docs/SUBMISSION_CHECKLIST.md
- Progress log and handoffs: docs/STATE.md (always read first, always update last)

## Logging (required)
- `LOGS.md` (repo root) is the shared, append-only build log. The PM and every subagent append an entry after each meaningful action: plan, build step, decision, test run, failure and fix, commit, phase done.
- Always write entries with `bash scripts/log.sh <who> "<title>"` and a heredoc body using the fields Did / How it works / Files / Checked / For Sunita / Next (format at the top of LOGS.md). Never open the whole LOGS.md; if you need recent history run `tail -60 LOGS.md`.
- "How it works" must be plain enough for Mihir to explain to a judge. "For Sunita" must say what changes for the ASHA or ANM.
- docs/STATE.md is the short current status (overwrite freely); LOGS.md is the full history (append only, never edit old entries).
- `scripts/commit.sh` adds a one-line commit entry automatically.

## How to work
- One subagent at a time (Claude Pro plan limits). Subagents return short summaries; keep the main context small.
- Start every phase by reading docs/STATE.md and the phase section of docs/BUILD_PLAN.md. Plan briefly, then build.
- Definition of done for any task: `npx tsc --noEmit` clean, relevant tests pass, `bash scripts/verify.sh` prints VERIFY_OK (for phases that touch runtime), docs/STATE.md updated with a dated handoff block, then `bash scripts/commit.sh "<conventional message>"`.
- If something is ambiguous, choose the simplest option that keeps all non-negotiables, write the decision in docs/STATE.md under "Decisions", and continue. Do not stop to ask Mihir unless a non-negotiable cannot be met.
- Never invent statistics. Only use numbers that appear in docs/PRODUCT_BRIEF.md or docs/REFERENCES.md.
- Keep user-facing copy short, plain, and in the user's language. Prose in docs: plain English, no em dashes.
