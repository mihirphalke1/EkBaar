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

## 2026-11-27 22:23 IST · pm · Phase 3 plan
**Did:** Resumed after the usage limit, confirmed health, planned Phase 3 Parser and extraction and handed it to parser-voice.
**How it works:** The parser turns one spoken sentence (Hindi, Marathi or Hinglish) into structured visits using plain rules, so it works with no internet key. Gemini is an optional helper, and every field it returns must quote the exact words the ASHA said.
**Files:** docs/STATE.md
**Checked:** npx tsc --noEmit -> clean; npx vitest run -> 51 passed
**For Sunita:** She can say a whole visit in her own words and the app understands it.
**Next:** parser-voice builds the no-key parts.

## 2026-11-27 22:23 IST · parser-voice · Phase 3 start
Did: Read specs, started Phase 3.
How it works: Rule parser first, Gemini optional later.
Files: none yet
Checked: n/a
For Sunita: nothing yet
Next: build lib/parser

## 2026-11-27 22:36 IST · parser-voice · Parser, safety, extract, speech built
Did: Built lib/parser (normalise, numbers, ordinals, readings, services, names, intents, finalize, gemini), lib/safety, lib/extract, lib/speech, /api/extract. 106 fixtures, 110 tests green.
How it works: Text is folded into a Roman skeleton while remembering original positions, so every field quotes the exact words said. Name spans are found, matched with Jaro-Winkler, ties broken by husband, hamlet and visit type. Gemini only fills gaps and every field it adds must carry a quote found in the text.
Files: lib/parser/*, lib/safety.ts, lib/extract.ts, lib/speech.ts, app/api/extract/route.ts, tests/unit/parser*.test.ts, tests/fixtures/utterances.json
Checked: tsc clean, vitest all green, accuracy 100% on fixtures.
For Sunita: She can say the day's visits in one breath in Hindi, Marathi or mixed and get them back for a yes or no.
Next: curl check, verify.sh, STATE.md, commit.

## 2026-11-27 22:41 IST · parser-voice · Phase 3 no-key part done
Did: Finished no-key Phase 3; verify.sh printed VERIFY_OK; STATE.md updated.
How it works: Rules parser answers first; Gemini path is ready but untested without a key.
Files: see STATE.md handoff
Checked: tsc clean, 110 tests green, curl returned engine rules with both events, VERIFY_OK.
For Sunita: Speaking visits in her own words now turns into confirm cards.
Next: PM runs the keyed Gemini check.
- 2026-11-27 22:41 IST · commit · feat: parser, safety, extract and speech

## 2026-11-27 22:42 IST · pm · verified parser-voice (Phase 3 no-key)
**Did:** Checked the Phase 3 no-key work. Paused for Mihir to add the optional Gemini key.
**How it works:** With no key, the server reads the golden sentence with the rule parser and returns two visits: Rekha Pawar ANC 4 with BP 110/70 and Hb 9.8, and Meena Bhoir newborn day 7. Each field carries the exact words it came from.
**Files:** none (verification only)
**Checked:** npx tsc --noEmit -> clean; npx vitest run -> 110 passed; curl POST localhost:3000/api/extract (no .env) -> engine "rules", both events; no Wispr API or transcribe code in app/lib
**For Sunita:** One sentence becomes two correct visits, even with no internet key.
**Next:** Keyed check with GEMINI_API_KEY (Mihir adds it to .env), then Phase 4.

## 2026-11-27 23:21 IST · pm · Phase 3 DONE, Phase 4 plan
**Did:** Closed Phase 3 without the keyed Gemini check (Mihir has no key) and planned Phase 4 ASHA experience for ui-asha.
**How it works:** The app understands spoken visits with plain rules alone, so it needs no key at all. Phase 4 builds the screens Sunita uses: speak or type once, check the read-back, confirm, and see her registers and money update.
**Files:** docs/STATE.md
**Checked:** Phase 3 no-key acceptance verified earlier (110 tests, curl engine "rules")
**For Sunita:** Next she gets the real Aaj screen with the Bolo box.
**Next:** ui-asha builds Phase 4.
- 2026-11-27 23:21 IST · commit · docs: close phase 3, plan phase 4
- 2026-11-27 23:21 IST · commit · docs: mark phase 3 done

## 2026-11-27 23:22 IST · ui-asha · Phase 4 start
Did: Read specs and APIs; plan shell, i18n, Aaj, confirm sheet, registers.
How it works: Dexie live queries feed an app context; parse via extract(); save via rules engine.
Files: none yet
Checked: n/a
For Sunita: n/a
Next: install shadcn pieces, write i18n.

## 2026-11-27 23:34 IST · ui-asha · Aaj, confirm sheet, registers built
Did: App shell (header, sync badge, lang toggle hi/mr/en, role switch placeholder, bottom nav), Aaj screen (money meter, Bolo textarea with 800 ms debounce, Web Speech mic, try chips, confirm sheet with source quotes and highlight, read-back, voice/tap yes-no, field fix, ambiguous/unknown names, safety banners, toast with undo and +Rs chip, due list, coach card), /registers with ANC/HBNC/HBYC/Teeka/TB, i18n hi/mr/en.
How it works: Dexie live queries feed AppProvider; text from Flow, mic or typing goes through one setText, parses with extract() after 800 ms; Haan saves a VisitEvent and rules engine derives claim lines; drafts kept in localStorage.
Files: app/page.tsx, app/registers/page.tsx, app/claim/page.tsx (placeholder), components/*, lib/i18n/*, lib/visits.ts, lib/card-utils.ts, tests/e2e/aaj.spec.ts
Checked: tsc clean, vitest 110 green, Playwright 8 green at 390x844 against npm run dev (a stale Docker container held port 3000 and was stopped).
For Sunita: she speaks once, hears the numbers back, says haan, sees rupees added and the next due visit.
Next: verify.sh, STATE handoff, commit.
- 2026-11-27 23:34 IST · commit · feat: ASHA Aaj screen, confirm flow and registers

## 2026-11-27 23:35 IST · pm · Phase 4 DONE (verified)
**Did:** Verified Phase 4 ASHA experience and closed it; paused for MIHIR CHECK C2.
**How it works:** Sunita speaks or types one sentence into the Bolo box. The app splits it into visits and shows one card per visit with the exact words each value came from, reads it back, and saves on "Haan, sahi hai". Registers and the newborn tracker update at once.
**Files:** docs/STATE.md
**Checked:** npx tsc --noEmit -> clean; npx vitest run -> 110 passed; bash scripts/verify.sh -> VERIFY_OK, 8/8 e2e at 390x844 against Docker; reviewed docs/screenshots/confirm-sheet.png
**For Sunita:** One sentence fills two visits; she sees and hears what was understood before anything is saved.
**Next:** MIHIR CHECK C2, then Phase 5 Money, ANM and reports.
- 2026-11-27 23:35 IST · commit · docs: close phase 4

## 2026-11-27 23:49 IST · pm · Phase 5 plan
**Did:** Mihir checked C2. Planned Phase 5: Paisa screen (ui-asha), then ANM dashboard, print views and /about (ui-anm-reports).
**How it works:** The Paisa screen turns saved visits into claim lines using the rules, shows what still needs a proof photo, and points out work done but never claimed. The ANM sees each line with the exact words it came from and approves or returns it.
**Files:** docs/STATE.md
**Checked:** C2 confirmed by Mihir ("continue")
**For Sunita:** She sees her month's money and what to fix before sending it.
**Next:** ui-asha builds /claim.

## 2026-11-27 23:52 IST · ui-asha · Phase 5 Paisa screen built and tested
Did: /claim Paisa screen, lib/claims.ts, proof capture, unclaimed cards, hi/mr/en strings, paisa e2e.
How it works: lines from useApp; confirm writes late-entry event via saveEvent; photo downscaled to JPEG and stored in Dexie proofs; send marks ready lines submitted and queues sync.
Files: app/claim/page.tsx, components/{claim-line,proof-capture,unclaimed-card}.tsx, lib/claims.ts, tests/e2e/paisa.spec.ts
Checked: 11 e2e green, 1,000/850/150 then 2,300/850/1,450, tsc clean, vitest 110.
For Sunita: big photo button, one green yes per prompt, summary spoken on tap.
Next: verify.sh, commit.
- 2026-11-27 23:53 IST · commit · feat: Paisa claim screen with proofs and unclaimed work

## 2026-11-27 23:53 IST · pm · verified ui-asha (Paisa)
**Did:** Checked the Paisa screen build before handing ANM and print work to ui-anm-reports.
**How it works:** Paisa adds up the month from the rules, shows forgotten work (Ravi's TB) to claim in one tap, and lets Sunita photograph missing proof.
**Files:** none (verification only)
**Checked:** git log -> 9d3d111; npx tsc --noEmit and npx vitest run (see below); ui-asha reported 11 e2e green, 1,000/850/150 -> 2,300/850/1,450
**For Sunita:** She sees exactly how much she earned and what to fix.
**Next:** ui-anm-reports builds /anm, /print and /about.

## 2026-11-27 23:56 IST · ui-anm-reports · Start: ANM dashboard, print views, about
Did: Read specs and ASHA handoff; planned /anm (lazy), /print/[view], /about, role switch.
How it works: ANM reads same Dexie data as ASHA via useApp; setLineStatus writes approve/query.
Files: (planning only)
Checked: n/a
For Sunita: Vandana sees what Sunita said next to each rupee.
Next: add i18n keys, build components, e2e.

## 2026-11-27 23:59 IST · ui-anm-reports · Finish: ANM, print, about built, tests green
Did: Built /anm, /print/[view] x5, /about, role switch, i18n keys, anm.spec e2e.
How it works: ANM reads the same Dexie data; setLineStatus writes approve/query; print views derive rows from events and lines.
Files: components/anm/*, components/print/*, app/anm, app/print, app/about, components/role-switch.tsx, tests/e2e/anm.spec.ts
Checked: tsc clean, vitest 110, playwright 19 on dev.
For Sunita: ANM sees her words and photo, queries come back as a remark on her claim line.
Next: verify.sh, commit.
- 2026-11-28 00:04 IST · commit · feat: ANM dashboard, print views and about page

## 2026-11-28 00:05 IST · pm · Phase 5 DONE (verified)
**Did:** Verified Phase 5 and closed it. Logged a P1: the demo numbers depend on the real date. Planned Phase 6.
**How it works:** The whole story now runs end to end. Sunita speaks two visits, claims Ravi's forgotten TB money, adds a proof photo, and sends the claim. The ANM sees each line with the exact words it came from, approves it, and prints the claim form.
**Files:** docs/STATE.md
**Checked:** npx tsc --noEmit -> clean; npx vitest run -> 110 passed; bash scripts/verify.sh -> VERIFY_OK, 19/19 e2e against Docker; reviewed docs/screenshots/anm.png
**For Sunita:** Her ANM can check and approve her claim without asking her to repeat anything.
**Next:** qa-verifier full pass for Phase 6.
- 2026-11-28 00:05 IST · commit · docs: close phase 5, plan phase 6

## 2026-11-28 00:11 IST · qa-verifier · Phase 6 QA full pass
Did: verify.sh VERIFY_OK, final-check (README/deck expected fails, Aadhaar copy fail), date matrix, viewports, axe, i18n, offline, non-negotiable scan, eslint.
How it works: Playwright scripts against the Docker build with pinned and mocked dates.
Files: docs/QA_REPORT.md, docs/STATE.md (Open bugs), docs/screenshots/qa/
Checked: 0 P0, 4 P1, 9 P2.
For Sunita: money may show wrong on some December days; contrast and 40 px header buttons to fix.
Next: owners fix P1, re-run verify.

## 2026-11-28 00:12 IST · pm · QA triage
**Did:** Read QA_REPORT (0 P0, 4 P1, 9 P2) and planned fixes, one owner at a time: scaffold-release (date-robust demo), then ui-asha (contrast, aria, eslint, Marathi leaks, Escape, gibberish, 48 px toggles), ui-anm-reports (About copy, links), rules-engine/parser-voice (the "treatment" string, eslint in lib/speech and tests).
**How it works:** The biggest issue is that the demo numbers change with the calendar date. The fix makes the demo data land in the current month on any day, so judges see the same story whenever they open it.
**Files:** docs/QA_REPORT.md, docs/STATE.md
**Checked:** verify.sh VERIFY_OK (qa-verifier); final-check fails README/deck (Phase 7) and the Aadhaar grep (P1)
**For Sunita:** Clearer badges, and the app always tells the same true story.
**Next:** scaffold-release fixes the date dependence.
- 2026-11-28 00:12 IST · commit · docs: QA report for phase 6

## 2026-11-28 00:18 IST · scaffold-release · Seed holds on any date
Did: Fixed P1 date dependence. Seed anchor = real/pinned day if >= 15 else the 15th; stored in settings.demoToday.
How it works: lib/dates seedAnchor; gen-seed moved b25 delivery to T-31 and HBYC history to -30n-1 so nothing crosses a month edge.
Files: lib/dates.ts, lib/seed.ts, scripts/gen-seed.mjs, public/seed/*, tests/unit/seed-demo.test.ts, tests/e2e/demo-dates.spec.ts, docs/STATE.md
Checked: 242 unit date cases and 5 e2e date cases pass.
For Sunita: money numbers are always the same on any day.
Next: verify and commit.
- 2026-11-28 00:19 IST · commit · fix: demo scenario holds on any date

## 2026-11-28 00:19 IST · pm · verified scaffold-release (date fix)
**Did:** Checked the date fix and recorded the anchor decision.
**How it works:** When the demo data loads, the app picks one "today" (the real date, or the 15th of the month if it is early in the month) and builds all demo visits around it. So the month always contains the same visits and the same money, whenever a judge opens it.
**Files:** docs/STATE.md
**Checked:** npx tsc --noEmit -> clean; npx vitest run -> 350 passed (every day Nov 2026 to Feb 2027 + 2028-02-29); scaffold-release reported Playwright 24 passed and VERIFY_OK
**For Sunita:** The demo shows her true month, every time.
**Next:** ui-asha fixes contrast, aria, eslint and the UI P2s.

## 2026-11-28 00:28 IST · ui-asha · Phase 6 fixes done
Did: contrast, label-in-name, eslint, 48px toggles, mr labels, Escape, gibberish hint, Paisa fold, axe e2e.
How it works: tokens darkened; proofLabel() maps stored labels; sheet keydown Escape; run() notes on no events.
Files: styles/tokens.css, components/*, app/page.tsx, app/claim/page.tsx, lib/i18n/*, tests/e2e/a11y.spec.ts
Checked: tsc, vitest 350, playwright 29, verify VERIFY_OK
For Sunita: kinder hints, shorter Paisa, readable colours.
Next: proof-zoom lint by ANM owner.
- 2026-11-28 00:28 IST · commit · fix: ASHA UI contrast, a11y, lint and polish

## 2026-11-28 00:29 IST · pm · verified ui-asha (Phase 6 fixes)
**Did:** Checked ui-asha's contrast, a11y, lint and polish fixes.
**How it works:** Text colours now pass the contrast check, the confirm sheet closes with Escape, and gibberish gets a kind hint. An automatic accessibility test runs on the three ASHA screens.
**Files:** none (verification only)
**Checked:** git log -> 59ebddc; npx tsc --noEmit -> clean; npx vitest run -> 350 passed; npx eslint . -> 15 errors left (proof-zoom 1, lib/speech 6, tests/e2e/fixtures 1, parser tests 7)
**For Sunita:** Badges are easier to read in sunlight, buttons are bigger.
**Next:** ui-anm-reports fixes About copy, link sizes, print/about landmarks, proof-zoom and fixtures lint.

## 2026-11-28 09:04 IST · ui-anm-reports · Phase 6 fixes
Did: reworded about.trust.3, a11y/landmarks/tap targets, lint, axe e2e.
How it works: see STATE.md handoff.
Files: lib/i18n/*, app/about/page.tsx, components/print/frame.tsx, components/anm/*, tests/e2e/*.
Checked: tsc, eslint, vitest, ANM/a11y e2e green; full e2e timed out on slow machine.
For Sunita: nothing visible changes except clearer text.
Next: Phase 7.
- 2026-11-28 09:04 IST · commit · fix: about copy, ANM and print a11y and lint

## 2026-11-28 09:06 IST · pm · verified ui-anm-reports (Phase 6 fixes)
**Did:** Checked ui-anm-reports' About, print and ANM fixes. verify.sh could not finish because the machine was overloaded by macOS background services (load average about 145), so the e2e runs timed out.
**How it works:** About no longer uses the ID word that the submission check looks for, links are bigger, print pages have proper page landmarks, and the ANM rows pass contrast.
**Files:** none (verification only)
**Checked:** git log -> ce308d5; uptime -> load 145 (ANECompilerService, Virtualization VM); full e2e deferred to one run after the last fixes
**For Sunita:** The ANM's approved lines are now readable.
**Next:** rules-engine rewords the "treatment" catalog text; parser-voice fixes lint; then one full verify.

## 2026-11-28 09:06 IST · rules-engine · Plain TB wording in catalog
Did: replaced "treatment" with "TB course" in catalog, i18n key, test; fixed lint warning.
- 2026-11-28 09:06 IST · commit · fix: plain TB wording in catalog

## 2026-11-28 09:07 IST · parser-voice · Lint types for Web Speech and parser tests
Did: typed RecEvent in lib/speech.ts, removed any in parser tests.
Checked: eslint 0 errors, tsc clean, vitest 350 green.
- 2026-11-28 09:07 IST · commit · fix: types for Web Speech and parser tests

## 2026-11-28 09:08 IST · pm · full verify after Phase 6 fixes
**Did:** Ran the full check after all Phase 6 fixes, once machine load dropped.
**How it works:** verify.sh rebuilds the Docker app from scratch with no keys and runs every browser test, including the full demo on several dates and the accessibility checks.
**Files:** none (verification only)
**Checked:** npx eslint . -> clean; bash scripts/verify.sh -> VERIFY_OK, vitest 350 passed, Playwright 32 passed
**For Sunita:** Everything she and her ANM touch is tested end to end.
**Next:** qa-verifier re-check; then close Phase 6.

## 2026-11-28 09:11 IST · qa-verifier · Phase 6 re-check
Did: re-checked all QA items, final-check, date spot checks, axe, scans.
How it works: Playwright scripts against :3000 plus greps.
Files: docs/QA_REPORT.md, docs/STATE.md
Checked: P0 0, P1 0, P2 3 open; final-check fails only README and deck.
For Sunita: money numbers are the same on any date.
Next: owners look at Escape re-test and axe region; Phase 7 README and deck.

## 2026-11-28 09:12 IST · pm · Phase 6 DONE
**Did:** Closed Phase 6 Hardening after the QA re-check (0 P0, 0 P1, 2 P2 open). Planned Phase 7.
**How it works:** Every bug that a judge could see is fixed. The demo tells the same story on any date, the screens pass contrast and accessibility checks, and all code passes lint and type checks. One command still starts the app with no keys.
**Files:** docs/STATE.md, docs/QA_REPORT.md
**Checked:** bash scripts/verify.sh -> VERIFY_OK (32 e2e, 350 unit); npx eslint . -> clean; final-check.sh fails only on README and deck (Phase 7)
**For Sunita:** A calmer, readable app that behaves the same every day.
**Next:** docs-readme writes the README, then deck-writer builds the deck.
- 2026-11-28 09:12 IST · commit · docs: close phase 6, plan phase 7

## 2026-11-28 09:13 IST · docs-readme · README and deploy guide
Did: wrote README.md, refined docs/DEPLOY.md, trimmed .env.example comments.
How it works: README follows README_SPEC; Wispr Flow described as app-only dictation; Gemini optional and untested live.
Files: README.md, docs/DEPLOY.md, .env.example, docs/STATE.md
Checked: all relative links and images exist; banned-word grep empty; final-check passes except deck lines.
For Sunita: nothing changes in the app.
Next: deck-writer; Mihir fills the repo URL.
- 2026-11-28 09:13 IST · commit · docs: README and deploy guide

## 2026-11-28 09:14 IST · pm · verified docs-readme
**Did:** Checked the README and deploy docs and filled the clone URL from the git remote.
**How it works:** A judge can copy two commands from the README, clone and docker compose up, and see the app on port 3000 with no keys.
**Files:** README.md, docs/STATE.md
**Checked:** grep README for transcribe|WISPR_API_KEY|Claude|Anthropic -> 0; docs-readme link check -> all resolve
**For Sunita:** No direct user impact; judges understand her story quickly.
**Next:** deck-writer builds the 5-slide deck and PDF.

## 2026-11-28 09:19 IST · deck-writer · Phase 7 pitch deck built and exported
Did: Built the 5-slide deck and PDF export, added npm run deck.
How it works: deck/index.html is plain HTML/CSS; scripts/export-deck.mjs prints it with Playwright chromium at 1600x900, one slide per page.
Files: deck/index.html, deck/confirm-sheet.png, deck/EkBaar_Deck.pdf, scripts/export-deck.mjs, package.json
Checked: pdfinfo shows 5 pages, 0.3 MB; pdftotext shows slide text and R1 to R14; no overflow in rendered slides.
For Sunita: nothing to do.
Next: final-check, commit.
- 2026-11-28 09:23 IST · commit · docs: pitch deck and PDF

## 2026-11-28 09:24 IST · pm · Phase 7 DONE, C3 pending
**Did:** Verified the deck and finalised DEMO_SCRIPT.md with the real on-screen labels, the Reset step, and a warning not to tap Meena's JSY card. Filled the README clone URL.
**How it works:** The README explains the app and runs in two commands; the 5-slide deck tells the story with real screenshots; the demo script lists each shot with exact buttons so the numbers match the rulebook on camera.
**Files:** docs/DEMO_SCRIPT.md, README.md, docs/STATE.md
**Checked:** pdfinfo deck/EkBaar_Deck.pdf -> 5 pages; pdftotext shows the single Wispr Flow API future-work line; bash scripts/final-check.sh -> ALL CHECKS PASSED
**For Sunita:** Judges see her day as it really is.
**Next:** MIHIR CHECK C3, then Phase 8 release.
- 2026-11-28 09:24 IST · commit · docs: final demo script

## 2026-11-28 09:32 IST · parser-voice · Read-back in Devanagari voices
Did: spoken text in Devanagari (lib/speech-text.ts), strict voice picking, no-voice note.
How it works: speak() only uses a voice of the matching language, else returns no-voice and the UI toasts voice.none.
Files: lib/speech-text.ts, lib/speech.ts, lib/safety.ts, components/use-speak.ts, confirm-sheet, app/page, claim page, i18n, tests.
Checked: tsc, eslint, vitest 370, verify.sh VERIFY_OK.
For Sunita: the phone needs a Hindi or Marathi voice installed.
Next: none.
- 2026-11-28 09:32 IST · commit · fix: read-back in Hindi and Marathi voices
- 2026-11-28 09:33 IST · commit · fix: read-back says the name first

## 2026-11-28 09:33 IST · pm · verified parser-voice (regional read-back)
**Did:** Checked the read-back voice fix (Mihir reported English diction) and the name-first order.
**How it works:** The screen still shows what she said, but the voice now reads a separate Devanagari sentence: name first, then the visit, then the readings, then "सही है?". Only a Hindi or Marathi voice may speak it; if the phone has none, a short note tells her how to download one.
**Files:** none (verification only)
**Checked:** git log -> e9b6b7c; npx vitest run -> 371 passed; parser-voice reported verify.sh VERIFY_OK on 01ba411
**For Sunita:** She hears her own language, with her patient's name first.
**Next:** deck-writer redesigns the deck.

## 2026-11-28 09:38 IST · deck-writer · Redesigned pitch deck
Did: Rebuilt the 5-slide deck from scratch with a warm teal, saffron and cream design system, phone frames, pipeline, timeline.
How it works: deck/index.html with embedded Fraunces and Mukta (deck/fonts), real app screenshots in deck/img, all text is HTML.
Files: deck/index.html, deck/fonts, deck/img, deck/preview/slide-1..5.png, deck/EkBaar_Deck.pdf, docs/DECK_SPEC.md (Visual style section replaced).
Checked: 5 pages, 1.4 MB, R1 to R14 extract, one "Wispr Flow API" mention, banned words grep clean, each slide viewed twice.
For Sunita: nothing needed.
Next: none.
- 2026-11-28 09:39 IST · commit · docs: redesigned pitch deck

## 2026-11-28 09:39 IST · pm · reviewed redesigned deck
**Did:** Reviewed all 5 redesigned slides as images after Mihir said the first deck was too plain.
**How it works:** The deck now has a clear visual system: big headlines, real app screens in phone frames, a picture of the five registers becoming one voice note, a step-by-step pipeline, a styled dependency table and a launch timeline. All words are still real text in the PDF for the judges' reader.
**Files:** none (review only)
**Checked:** pdfinfo -> 5 pages; pdftotext -> one "Wispr Flow API" mention, no Claude/Anthropic/treatment; deck-writer reported final-check ALL CHECKS PASSED
**For Sunita:** Judges see her real screens, not a template.
**Next:** Mihir reviews the deck (C3).

## 2026-11-28 10:15 IST · pm · Phase 7 DONE, Phase 8 plan
**Did:** Mihir approved the redesigned deck and README (C3). Closed Phase 7 and started Phase 8 Release with a final QA pass.
**How it works:** Before release, an independent tester re-runs every check on the exact build we ship: one-command Docker start with no keys, the full demo, the voice read-back, the deck PDF and the submission checks.
**Files:** docs/STATE.md
**Checked:** C3 confirmed by Mihir ("Looks good, continue")
**For Sunita:** No direct user impact; makes sure what judges open is what we tested.
**Next:** qa-verifier final pass.
- 2026-11-28 10:15 IST · commit · docs: close phase 7, plan release

## 2026-11-28 10:19 IST · qa-verifier · Release check 2026-11-28
Did: verify.sh VERIFY_OK, final-check ALL CHECKS PASSED, golden path at 390x844, read-back voice stubs, README/deck/git checks.
How it works: scratch Playwright scripts against docker on :3000; stubbed speechSynthesis with hi-IN and en-US voices.
Files: docs/QA_REPORT.md, docs/STATE.md, docs/screenshots/qa/release-*.png
Checked: no P0/P1; P2-C spoken Hb<7 includes values, P2-D deck price unsourced.
For Sunita: read-back is Hindi voice only, kind note when no voice.
Next: PM decides on P2-C/D, then submit.

## 2026-11-28 10:20 IST · pm · release QA triage
**Did:** Read the release QA (VERIFY_OK, ALL CHECKS PASSED, 0 P0, 0 P1). Sent the unsourced Wispr Flow price on deck slide 4 back to deck-writer. Kept the Hb < 7 spoken read-back as designed and recorded why.
**How it works:** For a very low Hb, the app reads the number back so the ASHA can confirm she said it right, then says only the fixed referral line; it never explains or advises.
**Files:** docs/STATE.md, docs/QA_REPORT.md
**Checked:** qa-verifier release check -> VERIFY_OK, final-check ALL CHECKS PASSED, golden path and labels match DEMO_SCRIPT
**For Sunita:** She can still catch a wrongly heard number before it is saved.
**Next:** deck price fix, then release commit.

## 2026-11-28 10:20 IST · deck-writer · Removed unsourced Wispr price
Did: Slide 4 Wispr cost cell now "Free tier with a weekly word limit; paid Pro plan".
How it works: text-only change in deck/index.html and docs/DECK_SPEC.md; PDF re-exported, 5 pages, no dollar sign.
Files: deck/index.html, docs/DECK_SPEC.md, deck/EkBaar_Deck.pdf, deck/preview/slide-4.png
Checked: slide 4 layout fine; grep for $ in PDF text returns 0.
For Sunita: deck cites only sourced numbers.
Next: none.
- 2026-11-28 10:21 IST · commit · docs: deck cites only sourced numbers

## 2026-11-28 10:21 IST · pm · Phase 8 DONE: release ready
**Did:** Closed Phase 8. The build, docs and deck pass every automated submission check.
**How it works:** One command (docker compose up) starts EkBaar on port 3000 with no keys. An ASHA says a visit once in Hindi, Marathi or Hinglish (through the Wispr Flow app or the phone mic), hears it read back in her language, confirms, and the registers, her claim and the ANM's dashboard all update. Money comes only from the NHM rule list.
**Files:** docs/STATE.md
**Checked:** bash scripts/final-check.sh -> ALL CHECKS PASSED; deck PDF 5 pages, no unsourced figures; qa-verifier release check -> 0 P0, 0 P1
**For Sunita:** EkBaar is ready to show: say it once, and the paperwork and the money follow.
**Next:** Mihir pushes, makes the repo public, records the video and submits.
- 2026-11-28 10:21 IST · commit · release: EkBaar round 2 submission
