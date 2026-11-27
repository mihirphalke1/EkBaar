# LOGS

Append-only build log for EkBaar. Every agent and the PM add an entry after each meaningful action: a plan, a build step, a decision, a test run, a fix, a commit. Newest at the bottom. Write entries with `bash scripts/log.sh <who> "<title>"` so nobody has to read this whole file.

Entry format:

## 2026-11-27 21:40 IST · <who> · <short title>
**Did:** what was done, in one to three sentences.
**How it works:** how the thing now works, in plain words (enough for Mihir to explain it to a judge).
**Files:** the files created or changed.
**Checked:** the command run and its result (for example `npx vitest run tests/unit/rules` -> 24 passed).
**For Sunita:** what this changes for the ASHA or ANM using the app (or "no direct user impact").
**Next:** the next step.

---


## 2026-11-27 16:51 IST · pm · Phase 1 plan
**Did:** Planned Phase 1 Foundation and handed it to scaffold-release.
**How it works:** We build the empty but working app shell first: Next.js, browser database with demo data, Docker with one command, and API stubs that answer without any keys.
**Files:** docs/STATE.md
**Checked:** docker ps -> daemon running; core.hooksPath not yet set (Mihir to run scripts/setup-git.sh)
**For Sunita:** Nothing visible yet; this makes sure the app opens on any machine with one command.
**Next:** scaffold-release builds Phase 1.

## 2026-11-27 17:02 IST · scaffold-release · Phase 1 foundation done
**Did:** Built the Next.js app shell, Dexie database with 40 demo beneficiaries, PWA files, API stubs, Docker setup, Vitest and Playwright smoke tests. Removed transcribe and Wispr key per Mihir.
**How it works:** First visit loads public/seed JSON into the browser database with dates relative to today; home shows the count; Reset demo data reloads it. Server routes are stateless stubs.
**Files:** app/, lib/db.ts, lib/seed.ts, lib/dates.ts, public/seed/*.json, public/sw.js, Dockerfile, docker-compose.yml, scripts/verify.sh (transcribe check removed), tests/
**Checked:** bash scripts/verify.sh -> VERIFY_OK (before final Wispr removal; rerun below), vitest 2 passed
**For Sunita:** No direct user impact yet; the app opens with one command and no keys.
**Next:** Phase 2 rules engine.
- 2026-11-27 17:03 IST · commit · feat: phase 1 foundation

## 2026-11-27 17:04 IST · pm · verified scaffold-release (Phase 1)
**Did:** Checked Phase 1 claims myself.
**How it works:** The app shell builds, runs in Docker on port 3000 with no .env, and shows the seeded beneficiary count from the browser database.
**Files:** none (verification only)
**Checked:** npx tsc --noEmit -> clean; npm test -> 2 passed; bash scripts/verify.sh -> VERIFY_OK (6/6, Playwright smoke passed against container)
**For Sunita:** The app opens with demo data on first load, with no setup.
**Next:** Finish the Wispr Flow API removal in docs, commit, then MIHIR CHECK C1.

## 2026-11-27 17:05 IST · pm · Wispr Flow API dropped; app dictation only
**Did:** Removed the Wispr Flow API layer by Mihir's decision (no API access): no /api/transcribe, no WISPR_API_KEY, no WAV encoder. Rewrote CLAUDE.md rule 8 and all specs, agent files and final-check.sh to match. Marked Phase 1 DONE.
**How it works:** Wispr Flow is used as the app: its phone bubble or desktop app types the ASHA's words into our normal text box, and we read the box after a short pause. Our own mic uses the browser's built-in speech recognition (Hindi, Marathi). Both end in the same parser. Gemini is the only optional key; with no keys the app still runs fully on rules.
**Files:** CLAUDE.md, docs/*.md (WISPR_FLOW, BUILD_PLAN, UI_SPEC, README_SPEC, DECK_SPEC, DEMO_SCRIPT, DEPLOY, REFERENCES, STATE, PRODUCT_BRIEF, PARSER_SPEC, DESIGN_FOR_SUNITA), .claude/agents/*.md, START_HERE.md, KICKOFF_PROMPTS.md, STARTER_PROMPT.md, scripts/final-check.sh
**Checked:** grep WISPR_API_KEY|transcribe|lib/audio -> no hits outside LOGS.md; deck has one future-work line
**For Sunita:** She taps the Wispr Flow bubble and speaks; the words land in the Bolo box. If the phone mic is blocked she gets a kind message pointing her to the bubble or typing.
**Next:** MIHIR CHECK C1, then Phase 2 Rules engine.
- 2026-11-27 17:05 IST · commit · chore: use Wispr Flow app dictation only

## 2026-11-27 18:44 IST · pm · Phase 2 plan
**Did:** Mihir checked C1 and pushed to GitHub. Planned Phase 2 Rules engine and handed it to rules-engine.
**How it works:** All money logic lives in one set of pure functions with tests, so every rupee on screen can be traced to a written rule, never to the AI.
**Files:** docs/STATE.md
**Checked:** git log origin/main -> e514578 (pushed)
**For Sunita:** Her claim amounts will match the official rule list exactly.
**Next:** rules-engine builds lib/rules.

## 2026-11-27 18:57 IST · rules-engine · Phase 2 rules engine done
**Did:** Built catalog, claim builder, missing proof, earned-but-unclaimed, in-progress, next due visits, month summary.
**How it works:** Events in, lines out. A line appears in the month of the event that completed the rule; stored lines are never duplicated.
**Files:** lib/rules/*, tests/unit/rules.test.ts, tests/unit/rules-demo.test.ts
**Checked:** vitest unit -> 49 passed; tsc --noEmit clean; demo 1,000/850/150 then 2,300/850/1,450 reproduced.
**For Sunita:** Money and missing-proof flags are now computed in one tested place; no AI involved.
**Next:** Seed fixes for b28, b36 (see STATE); ASHA/claim UI.
- 2026-11-27 18:57 IST · commit · feat: rules engine and claim builder

## 2026-11-27 19:00 IST · pm · verified rules-engine (Phase 2)
**Did:** Checked Phase 2 claims. Found a seed mismatch and a flaky test; sent the seed fix to scaffold-release.
**How it works:** The rules give the right demo numbers on the six demo people, but extra seed events would add two more lines (1,300 instead of 1,000) and extra "earned but not claimed" prompts.
**Files:** none (verification only)
**Checked:** npx tsc --noEmit -> clean; npx vitest run -> first run 2 failed (rules-demo duplicate check, seed reset), next 4 runs 49 passed (flaky)
**For Sunita:** The demo screen must show her exact numbers and only Ravi's TB as the missed claim, so the story is clear.
**Next:** scaffold-release fixes seed and the flaky tests.

## 2026-11-27 19:09 IST · scaffold-release · Seed matches demo scenario
Did: fixed gen-seed so seed events derive 1,000/850/150; added seed-demo test; raised vitest timeouts (flaky cause: 5 s default under cold imports).
How it works: see STATE.md handoff.
Files: scripts/gen-seed.mjs, public/seed/*, tests/unit/seed-demo.test.ts, vitest.config.mts, docs.
Checked: tsc clean, vitest x5 green.
For Sunita: Paisa shows Ravi's TB (and Meena's delivery) as unclaimed.
Next: verify and commit.
- 2026-11-27 19:12 IST · commit · fix: seed matches demo scenario

## 2026-11-27 19:13 IST · pm · Phase 2 DONE
**Did:** Verified the seed fix and closed Phase 2 Rules engine.
**How it works:** Every rupee comes from a small rule list in lib/rules. The app adds up the lines for the month, marks which ones still need a proof photo, and spots work the ASHA did but never claimed. On the demo data it shows 1,000 earned, 850 approved, 150 pending, and after the demo steps 2,300 / 850 / 1,450, as the rulebook says.
**Files:** docs/STATE.md
**Checked:** npx tsc --noEmit -> clean; npx vitest run -> 51 passed; scaffold-release reported verify.sh VERIFY_OK and 5 green runs
**For Sunita:** She sees exactly what she earned and what she forgot to claim, like Ravi's TB course worth 1,000.
**Next:** Phase 3 Parser and extraction (parser-voice), no-key parts first, then pause for the Gemini key.
- 2026-11-27 19:13 IST · commit · docs: close phase 2
- 2026-11-27 19:13 IST · commit · docs: handoff before phase 3
