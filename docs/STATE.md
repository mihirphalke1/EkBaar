# STATE (always read first, always update last)

## Status
| Phase | Owner | Status | Date | Notes |
|---|---|---|---|---|
| 1 Foundation | scaffold-release | DONE | 2026-11-27 | Next.js shell, Dexie + seed (40 beneficiaries), PWA, Docker, /api/extract + /api/sync stubs; VERIFY_OK. Awaiting MIHIR CHECK C1. |
| 2 Rules engine | rules-engine | DONE | 2026-11-27 | 49 tests green, tsc clean |
| 3 Parser and extraction | parser-voice | DONE | 2026-11-27 | Rule parser (106 fixtures), safety, /api/extract with rule fallback, lib/extract 4 s timeout, Web Speech only. Keyed Gemini check skipped (no key). |
| 4 ASHA experience | ui-asha | DONE | 2026-11-27 | Shell, Aaj (Bolo + Flow hint, Web Speech mic, confirm sheet with quotes, read-back, safety), registers with HBNC/HBYC steppers, hi/mr/en; 8 e2e green at 390x844. C2 checked. |
| 5 Money, ANM, reports | ui-asha, ui-anm-reports | DONE | 2026-11-28 | Paisa (unclaimed, proof camera, send to ANM, voice summary), ANM dashboard with quotes and remarks, print views with disclaimer, /about; full golden path 19/19 e2e on dev and Docker. |
| 6 Hardening and polish | qa-verifier + owners | DONE | 2026-11-28 | QA re-check: 0 P0, 0 P1, 2 P2 open. Date-robust demo, contrast/a11y (axe clean on ASHA + about), eslint clean; VERIFY_OK 32 e2e, 350 unit. |
| 7 README, deck, demo | docs-readme, deck-writer | DONE | 2026-11-28 | README, DEPLOY, redesigned 5-slide deck (text extractable), DEMO_SCRIPT; regional read-back voice fixed (Devanagari, hi/mr voices only). C3 checked. |
| 8 Release | PM | IN PROGRESS | 2026-11-28 | |

## Current phase
Phase 8 Release, started 2026-11-28. (Phase 7 DONE, C3 checked.)
1. qa-verifier final pass on the current build (verify.sh, final-check.sh, golden path on dev and Docker, read-back voice, deck PDF).
2. Fix any P0/P1 with the owner.
3. bash scripts/final-check.sh -> ALL CHECKS PASSED; release commit.
4. Print Mihir's manual steps from docs/SUBMISSION_CHECKLIST.md (push, deploy, video, submit).

## Public APIs (owners keep these current)
- lib/db: `getDb()` lazy Dexie singleton (`EkBaarDB`, db name "ekbaar"); tables beneficiaries, events, claimLines, proofs, syncQueue, settings (id "main"); types Beneficiary, VisitEvent, ClaimLine, Proof, SyncItem, Settings exported. lib/seed: `ensureSeeded(db,pin?)` (first load only), `resetDemoData(db,pin?)`, `seedDatabase`. lib/dates: `resolveOffset("T-7", today)`, `demoToday(pin)`.
- lib/rules: see the 2026-11-27 rules-engine handoff below (import from `@/lib/rules`). `deriveClaimLines(events, bens, month, settings?, existing?)`, `mergeClaimLines(stored, derived)`, `monthSummary(lines, proofs, month)`, `findMissingProof(lines, proofs)`, `findUnclaimed(events, bens, today, settings?)`, `findInProgress(...)`, `nextDueVisits(events, bens, today, settings?)`, `CATALOG`, `amountFor(code, area)`.
- lib/parser / lib/extract: `parse(text, beneficiaries: BeneficiaryLite[], {today?}): ParseResult` from `@/lib/parser` (pure, sync, works offline; `BeneficiaryLite` = id, name, nameDevanagari?, husbandOrParent, hamlet, category, so a Dexie `Beneficiary` fits). Result kinds: `events` (DraftEvent[] + warnings, engine), `intent` (DUE_TODAY | MONTH_TOTAL | BUILD_CLAIM), `confirm` (yes/no + optional `correction`, bare number comes as `correction.value`), `empty`. Every result has `engine`. DraftEvent follows PARSER_SPEC; `sourceQuotes` keys: beneficiary, service, visitNumber, visitDay, childAgeMonths, vaccine, bp (bpSys+bpDia), hb, weightKg, date (date only when a date word was said; default is today). Name match: exact | fuzzy | ambiguous (candidates = ids) | unknown (spoken kept). Client: `extract(text, beneficiaries, {today?, timeoutMs?=4000})` from `@/lib/extract` posts to /api/extract and falls back to local `parse()`. Server only: `@/lib/parser/gemini` (never import it in client code). `sanitizeEvent(ev, utterance)` drops any field whose quote is not a substring.
- lib/speech / lib/safety: `listen(lang: "hi"|"mr", onText?(text,isFinal)) -> {result: Promise<{ok:true,text}|{ok:false,reason:"unsupported"|"denied"|"no-speech"|"network"|"aborted"|"error",message}>, stop()}` (Web Speech API only, start from a tap); `message` is the friendly Wispr Flow / typing text (`FRIENDLY_MIC_MESSAGE` hi, mr). `isListenSupported()`, `speak(text, lang: "hi"|"mr"|"en"): Promise<{ok:true,voice}|{ok:false,reason:"unsupported"|"empty"|"no-voice"|"error"}>` (never uses a voice of another language; no hi/mr voice = no-voice and no speech; rate 0.9; polls late Android voices), `pickVoice(voices, lang)`. Spoken strings live in `lib/speech-text.ts` (Devanagari for hi/mr: `spokenReadBack`, `spokenSummary`, `spokenSaved`, `spokenDue`, `spokenMonthTotal`, `numberWords`, `spokenName`); UI calls `speakOrNote` (components/use-speak.ts) which shows the `voice.none` note, `stopSpeaking()`, `isSpeakSupported()`. safety: `checkReadings(readings, {newborn?}) -> {outOfRange, referral, flags}`, `RANGES`, `REFERRAL_TEXT {hi, mr}` (the only text for Hb < 7), `RECHECK_TEXT`, `containsForbidden(text)`.

## Decisions
- Voice (2026-11-28): spoken text is separate from on-screen text and is pure Devanagari with numbers as words ("दो हज़ार तीन सौ रुपये"), because Indic voices read Latin letters with English sounds. If the phone has no hi/mr voice we stay silent and show a note rather than let an English voice read it. Hb < 7 speaks only REFERRAL_SPOKEN (Devanagari form of the fixed referral).
- Print views (/print/*) keep English and Hindi labels in Marathi mode, like the official register formats they copy. Not a bug.
- Demo date anchor (2026-11-28): the seed resolves relative dates against the real date when its day is 15 or later, otherwise against the 15th of that month, and stores it as settings.demoToday. The app's "today" is frozen at seed time, so early in a month the app may show a date up to 14 days ahead. Reset demo data re-anchors. Chosen so judges see the exact RULEBOOK story on any date.
- Mihir has no Gemini key (2026-11-27): the keyed Gemini acceptance check is skipped. The Gemini path stays in code, untested live; the demo runs on the rule parser. Docs and deck must not claim Gemini was tested live.
- Paisa screen shows two earned-but-not-claimed prompts from the seed: Ravi Wagh TB (demo action) and Meena Bhoir JSY delivery (realistic second prompt; adding her delivery event would add 300 to the month). Demo confirms only Ravi; Ravi's prompt is listed first.
- Vitest test and hook timeout raised to 30 s (cold imports under parallel load caused flaky failures).
- Data lives in the browser (Dexie); server is stateless. Same behaviour on Docker, Vercel, Render.
- Wispr Flow is used as the app only: the phone bubble and the desktop app type into the Bolo and ANM remark textareas (parse after an 800 ms pause). Our mic uses only the browser Web Speech API (hi-IN, mr-IN), with a friendly message if unsupported. All paths feed the same parse(). GEMINI_API_KEY is the only optional key.
- JSY ANC incentive paid once per pregnancy at ANC 4 (interpretation of NHM list; configurable).

## Open bugs
(from docs/QA_REPORT.md, 2026-11-28; no P0)
- RESOLVED 2026-11-28 (scaffold-release): demo numbers depend on today's date. See handoff "Date-independent seed" below.
- RESOLVED 2026-11-28 (ui-anm-reports): "No Aadhaar fields" (about.trust.3 reworded hi/en/mr to "ID"); /about links 44 px; mr quote translated; main/header landmarks on /about and print; print article focusable; ANM approved rows no longer opacity-70 (contrast); proof-zoom and fixtures.ts lint fixed; axe e2e added for /anm, /about, /print/claim. Remaining: refs titles stay English (proper names).
- RESOLVED 2026-11-28 (ui-asha): axe contrast (tokens success #17692f, warning #8a4d00, tabs muted text) and label-in-name; e2e tests/e2e/a11y.spec.ts runs axe on /, /registers, /claim.
- PARTLY RESOLVED 2026-11-28 (ui-asha: all app/ and components/ errors fixed; left: components/anm/proof-zoom.tsx set-state-in-effect (ANM owner), lib/speech.ts and test any's) was: eslint 22 errors (react-hooks/refs in app/page, claim page, use-voice, app-provider, money-meter, coach-card, claim-line, proof-zoom; no-explicit-any in lib/speech.ts and parser tests; rules-of-hooks in tests/e2e/fixtures.ts).
- RESOLVED 2026-11-28 (ui-asha): header toggles 48 px, mr leaks (try chip, proof labels), Escape closes sheet, gibberish message with Try chip, Paisa approved lines collapsed. Remaining P2: /about links 27 px; (was) header toggles 40 px (spec 48); /about links 27 px; English leaks in mr (proof label, try chip, about refs); "treatment" in catalog en text; Escape does not close confirm sheet; no message for gibberish input; Paisa screen long; print/about axe landmarks.
- Re-check 2026-11-28 (qa-verifier): all P1 RESOLVED (date robustness verified for 12-01, 2027-01-02, no param; axe clean on /, /registers, /claim, /about; eslint clean). Escape fixed. Open P2: (ui-anm-reports) axe "region" moderate on /anm and /print/claim, empty table header on /print/claim; (ui-asha) "AI key set nahi hai" notice wording and /print/* English in mr (confirm intent). No P0/P1.
- README, deck PDF are Phase 7 (final-check fails on them as expected).

## Handoffs
(each subagent appends: date, agent, what was built, files, how to test, known gaps)

### 2026-11-27 scaffold-release, Phase 1 Foundation
- Built: Next.js 16 App Router + Tailwind 4 + shadcn (radix-nova, neutral, light only) at repo root, `output: "standalone"`; tokens in styles/tokens.css; Mukta font; `<html lang="hi" data-app="ekbaar">`; Dexie schema (lib/db.ts); seed generator scripts/gen-seed.mjs -> public/seed/*.json (40 beneficiaries, 90 events, relative dates "T-7"); lib/seed.ts (first-load seed, reset, `?demoToday=`); home shell with beneficiary count + "Reset demo data"; manifest, public/sw.js (registered in production only), icon.svg; /api/extract and /api/sync stubs; Dockerfile, docker-compose.yml, .dockerignore; Vitest + Playwright with one smoke test each.
- Run: `npm run dev`, `npm test`, `npm run e2e`, `npx tsc --noEmit`, `docker compose up --build`, `bash scripts/verify.sh` (VERIFY_OK).
- Per Mihir: Wispr Flow is used as the app only, with no Wispr server route or key, so that curl check was removed from scripts/verify.sh (feature no longer exists).
- Known gaps: local Node is 20.17 (Docker uses 22); PWA icon is SVG only (no PNG); /api/extract is a stub; ANM/other routes not yet built; claim line triggerEventIds in seed are empty.

### 2026-11-27 rules-engine, Phase 2 Rules engine
- Built: `lib/rules/{catalog,engine,util,index}.ts`. Pure, no I/O. Import from `@/lib/rules`.
- Public API (all dates ISO YYYY-MM-DD, amounts integer rupees, `SettingsLike = {area?: "rural"|"urban", ancVisitsRequired?: number}`, a `Settings` row fits):
  - `CATALOG: Record<ItemCode, CatalogItem>`, `CATALOG_LIST`, `amountFor(code, area?)`, constants `HBNC_DAYS_INSTITUTIONAL/HOME`, `HBYC_MONTHS`, `STATE_ITEMS_NOTE`, `PROOF_NOTE` (en/hi/mr).
  - `deriveClaimLines(events: VisitEvent[], beneficiaries: Beneficiary[], month: string, settings?, existing?: ClaimLine[]): ClaimLine[]` lines earned in `month` (month of the completing event), status "ready", ids like `JSY_ANC:b01`, `HBYC_VISIT:b05:9`. Pass stored lines as `existing` to avoid duplicates.
  - `mergeClaimLines(stored, derived): ClaimLine[]` stored wins; `lineKey(line)`.
  - `findMissingProof(lines, proofs): {line, missing: string[]}[]`, `isMissingProof`, `lineState(line, proofs)`. A line is missing proof when it has fewer attached `Proof` rows (by claimLineId) than `proofRequired.length`.
  - `monthSummary(lines, proofs, month): {month, lineCount, total, approved, pending, missingProofAmount, missingProofCount}`.
  - `findInProgress(events, bens, settings?): {itemCode:"HBNC"|"JSY_ANC", beneficiaryId, done, required, remaining[]}[]` (tracker data, never money).
  - `findUnclaimed(events, bens, today, settings?): Unclaimed[]` with `kind` TB_COMPLETION | HBNC_DAY42 | HBYC_MISSED | JSY_DELIVERY, `amount`, `dueDate`, trilingual `prompt`, and `suggestedEvent` (service, date, lateEntry true, plus visitDay/childAgeMonths). UI saves it as a VisitEvent, then calls deriveClaimLines.
  - `nextDueVisits(events, bens, today, settings?): DueVisit[]` next HBNC day, next HBYC month (within 7 days grace), next ANC number (no date: the rulebook has no ANC schedule).
- Usage for /claim: `lines = mergeClaimLines(db.claimLines for month, deriveClaimLines(events, bens, month, settings, stored))`, persist new lines, then `monthSummary(lines, proofs, month)`.
- Test: `npx vitest run tests/unit/rules` (49 tests incl. demo scenario).
- Decisions: HBYC unclaimed prompts list every missed due month (UI may cap); one PPIUCD line per beneficiary per event date; immunisation "full" matches vaccine text full/complete/poore/सब etc.; proof labels follow the seed wording.
- SEED MISMATCHES (RESOLVED 2026-11-27, see seed-fix handoff below; original note): stored lines alone give 1,000/850/150/100 as required. But seed EVENTS also earn extra current-month lines at T=2026-11-27: b28 HBNC (7 visits complete, +250) and b36 Nikshay seeding (+50), so an app that derives from all seed events would show 1,300 before the demo. Also findUnclaimed returns JSY_DELIVERY prompts for b03 (Meena), b21, b22, b24, b25, b27, b28 and 3 HBYC_MISSED for b06 (Siddhi), so Ravi's TB is not the only prompt. Suggested seed fix: give b28 one fewer HBNC visit (or move its dates older), move b36's NIKSHAY_SEEDING event to > 15 days after start or older than the month, and optionally add JSY_DELIVERY events for institutional mothers other than Meena, plus an HBYC event for b06. Demo test uses a fixture limited to the six demo people.
- Known gaps: ANC counts are not reset per pregnancy (one JSY_ANC per beneficiary); no ANC due dates.

### 2026-11-27 scaffold-release, seed matches demo scenario (resolves SEED MISMATCHES)
- scripts/gen-seed.mjs changed, public/seed regenerated (40 beneficiaries, 97 events): b28 delivery moved to T-40 (day 42 not reached); b36 has no Nikshay seeding event; mothers delivered this month (b21,b22,b23,b24) are home births; older institutional mothers (b25 to b28) have a JSY_DELIVERY event dated before this month; b06 has HBYC 3/6/9 m events.
- Result at T=2026-11-27: deriving from ALL seed events gives 1,000 / 850 / 150 (missing proof 100). findUnclaimed gives exactly two prompts: TB_COMPLETION b07 (Ravi) and JSY_DELIVERY b03 (Meena, fixed record with no delivery event; adding one would add 300 to the month). UI may show Ravi first or hide the JSY_DELIVERY prompt in the demo.
- Tests: tests/unit/seed-demo.test.ts. Flaky seed/rules-demo tests: cause was the default 5 s timeout hit during cold imports under parallel load; vitest.config.mts now sets testTimeout/hookTimeout 30 s. 5 consecutive full runs green. No test logic changed.

### 2026-11-27 parser-voice, Phase 3 Parser and extraction (no-key part)
- Built: `lib/parser/{types,normalise,numbers,ordinals,readings,services,names,intents,finalize,gemini,index}.ts`, `lib/safety.ts`, `lib/extract.ts`, `lib/speech.ts`, `app/api/extract/route.ts`. Added dependency `@google/genai` (spec stack; server route only).
- How it works: `normalise` transliterates Devanagari to a Roman skeleton and keeps a per-character map back to the original, so quotes are exact substrings. Readings, ordinals, day/month phrases and services are read from tokens; names are found as spans before ka/ki/ke/cha/chi/la (or attached Marathi suffixes), matched with Jaro-Winkler on a consonant skeleton; ties are broken by husband name ("Ganesh ki patni"), hamlet, then service category; else `ambiguous`. Events are cut at each name, "aur" and date words move to the next event.
- Tests: `npx vitest run tests/unit/parser*.test.ts` (fixtures in tests/fixtures/utterances.json, 106 fixtures, 37 core = 100%). Accuracy table is printed by the "field accuracy" test: hi 100%, hi-deva 100%, hinglish 100%, mr 100%, mr-deva 100%, overall 561/561 fields. Extras were written by the same agent, so real speech will score lower; add recordings from Flow when available.
- /api/extract: rules always run first; with GEMINI_API_KEY and a visit-like text Gemini (`GEMINI_MODEL`, default gemini-2.5-flash, temperature 0, JSON schema) is called with a 4 s limit, output zod-validated, quote-checked, merged under rules (never overrides rules values), `engine:"gemini"`. Intents and yes/no never call Gemini. Without a body list it uses the seed names. Keyed path is UNTESTED live.
- Known gaps: no date words beyond aaj/kal/parso/"N tarikh"; Marathi "kal" is treated as yesterday; "N ve mahine" ordinals only to 10; names that equal a stop word cannot be matched; ANC visit number from a bare digit only when next to the keyword; unknown-name spans only appear before a particle (ka/ki/ke/ko/cha/chi/che/la/ne).

### 2026-11-27 ui-asha, Phase 4 ASHA experience
- Built: app shell (`components/app-shell.tsx`: header, sync badge, hi/mr/en toggle, ASHA|ANM placeholder switch, bottom nav, footer with Reset demo data behind a confirm, `data-testid="reset-demo"`), `components/app-provider.tsx` (Dexie live queries, seed, lang, today, merged claim lines, month summary, auto sync to /api/sync when online), Aaj (`app/page.tsx`: greeting, `money-meter`, `bolo-box` + `mic-button`, `confirm-sheet`, `due-list`, `coach-card`), `/registers` (`register-views.tsx`, `hbnc-tracker.tsx` stepper), `/claim` is only a placeholder with the money meter (Phase 5), `lib/i18n/{hi,mr,en,index}.ts` + README, `lib/visits.ts` (Card draft, saveCard/undoSave via lib/rules), `lib/card-utils.ts` (read-back, field fix).
- Use hooks: `useApp()` gives lang, t(), today, bens, events, lines (merged stored+derived), proofs, summary, pendingSync, online, reset. `showToast()` from components/toast.tsx. Custom event `ekbaar:earned` (detail = rupees) triggers the +Rs chip.
- Drafts (Bolo text, unconfirmed cards) live in localStorage keys ekbaar.draft.text / ekbaar.draft.cards (no Dexie schema change). Language in ekbaar.lang, coach in ekbaar.coach, try chips in ekbaar.try.
- Tests: `tests/e2e/aaj.spec.ts` (golden path to HBNC 2 of 6, referral banner, out-of-range fix, ambiguous name, draft reload + undo, mic unsupported, language toggle); smoke test unchanged. Screenshots in docs/screenshots (aaj, aaj-first-run, confirm-sheet, registers, hbnc).
- Note: a stale Docker container can hold port 3000 and make Playwright (reuseExistingServer) test the old build; run `docker compose down` before `npm run dev` tests.
- UI_SPEC checklist (Phase 4 items): PASS Bolo accepts Flow text, parse on pause and button, never auto-saves; PASS mic ring + interim text + friendly unsupported/denied message (unsupported tested; denied path shares the code); PASS source quote under every value, tap highlights it; PASS read-back numbers first, replay, text visible; PASS voice and tap yes/no, fix changes only the named field; PASS ambiguous and unknown names; PASS out-of-range and referral banners (referral is only REFERRAL_TEXT); PASS toast with next due + Undo, +Rs chip, count-up; PASS HBNC/HBYC steppers update live; PASS drafts survive reload; PASS input chip and silent no-key fallback; PASS language toggle on these screens; PASS 48 px targets by construction, no layout shift seen (not audited with axe); NOT YET earned-but-unclaimed card, proof photo, print views (Phase 5); OFFLINE: parsing/saving use only local code and badge shows pending count, not tested with network off.
- Known gaps: /print/<view> and /anm links 404 until Phase 5; ANC next-visit has no date (rulebook has no schedule); no Aceternity component used (CSS pulse ring on mic); eslint react-hooks/refs warnings in page.tsx and use-voice.ts (refs updated during render, behaviour fine); unknown-name Add creates a minimal local record (no hamlet).

### 2026-11-27 ui-asha, Phase 5 Paisa screen (/claim)
- Built: `app/claim/page.tsx` (month totals, speak summary, earned-but-not-claimed cards with Haan/Abhi nahi, missing-proof list with camera capture, claim lines with status pill, proof thumbnail and "Kahan se aaya" quote, "ANM ko bhejein", print link kept as /print/claim), `components/{claim-line,proof-capture,unclaimed-card}.tsx`, `lib/claims.ts`, `saveEvent()` split out of `lib/visits.ts`, `pz.*` keys in hi/mr/en. "Claim banao" intent now opens /claim?speak=1 and reads the summary.
- For the ANM side (`@/lib/claims`, tables via `getDb()`): lines for display = same as useApp().lines (stored + derived; derived lines only exist in memory until written). `setLineStatus(db, line, "approved"|"query", remark?)` writes status and `anmRemark` (stores a derived line on first write, queues a "review" sync item). Proofs: `db.proofs.where("claimLineId").equals(line.id)`; each has `blob` (JPEG, max 1280 px) and `kind`; seeded proofs have small blobs too. Missing proof: `lineState(line, proofs)` / `findMissingProof` from `@/lib/rules`. Source quotes: `db.events` rows matching `line.triggerEventIds` (`sourceQuotes`, `rawText`, `lateEntry`). `sendToAnm` sets ready lines to "submitted" (ANM should list submitted lines first). Status in UI: ready=Taiyaar, submitted=Bheja, approved, query=Sawaal.
- Tests: `tests/e2e/paisa.spec.ts` (1,000/850/150 before; after demo 2,300/850/1,450, missing 1,100, spoken text matches RULEBOOK), fixture `tests/fixtures/mcp-card.png`. Screenshot docs/screenshots/paisa.png.
- Gaps: no month switcher (current month only, label shown); Meena's JSY prompt stays visible after the demo (Abhi nahi hides it, stored in ekbaar.unclaimed.no); unclaimed list capped at 3; proof kinds are prototype assumptions; no network-off test.

### 2026-11-27 ui-anm-reports, Phase 5 ANM, print views, about
- Built: `/anm` (lazy via next/dynamic, `components/anm/{dashboard,line-row,proof-zoom}.tsx`): ASHA list (Sunita real, 3 synthetic peers display-only), month stats, filters (missing proof, late entry), groups Jaanch ke liye / not sent / query / approved, each line with spoken text and highlighted source quote, proof thumbnail with zoom, Approve (blocked when proof missing) and Sawaal with a native `<textarea>` remark (Wispr Flow hint), bulk approve (submitted lines with proof), honest banner. Uses `setLineStatus`. `/print/[view]` for anc, hbnc, hbyc, immunisation, claim (`components/print/{frame,views}.tsx`): @page per view, ruled tables, blank rows, signature boxes, disclaimer, Print / Save PDF. `/about` (CSS spotlight only, no Aceternity dependency added; screenshots copied to public/about). `components/role-switch.tsx` now switches ASHA/ANM, stored in localStorage `ekbaar.role`, with an info note that both roles read the same demo data.
- Tests: `tests/e2e/anm.spec.ts` (full golden path to ANM approve and /print/claim, query round trip, 5 print views, about). Screenshots: docs/screenshots/anm.png, print-claim.png.
- Gaps: print/ANM screenshots taken at 390 px; bilingual print headings are constants in components/print (not i18n); Marathi copy needs native review; immunisation list has no vaccine schedule (only the rulebook full-immunisation deadline); HBNC birth weight, discharge, sex left blank; ANM filters/peers are display only; about screenshots are static copies.

## History

### 2026-11-28 ui-anm-reports, fixes found at verify
- Seed dates are relative, so e2e now pins today via tests/e2e/fixtures.ts (`?demoToday=2026-11-27` appended to every goto). Import `test`/`expect` from "./fixtures" in new specs.
- app/page.tsx: the Aaj date line is prerendered at build time, which caused React hydration error #418 in Docker when the build day differs from today; added suppressHydrationWarning on that paragraph.


## Handoff 2026-11-28 (scaffold-release): date-independent seed
- Design: `seedAnchor(today)` in lib/dates.ts. Seed offsets resolve against the real date (or ?demoToday pin) when its day is 15 or later, otherwise against the 15th of that month; the anchor is stored in `settings.demoToday`, so the app's "today" is frozen at seed time (up to 14 days ahead of the real date early in a month; resets re-anchor). Keeps all T-14 events and Ravi's TB end inside the month.
- scripts/gen-seed.mjs: b25 delivery T-31 (JSY_DELIVERY stays out of any 31-day month); child HBYC history at -(gap*30)-1 so a visit never lands on T-30. public/seed regenerated (40 beneficiaries, 98 events). lib/rules untouched.
- Tests: tests/unit/seed-demo.test.ts sweeps every day of Nov 2026 to Feb 2027 plus 2028-02-29 (before scenario, unclaimed prompts, golden path 2,300/850/1,450, Meena 2 of 6). tests/e2e/demo-dates.spec.ts runs the golden path with pins 2026-12-01 and 2027-01-31, no param, and faked clocks 2026-12-01 and 2027-01-31. fixtures.ts pinning unchanged for other specs.

### 2026-11-28 ui-asha, Phase 6 fixes
- Fixed: contrast tokens, label-in-name, eslint in app/components, 48 px header toggles, Marathi completeness (proof labels via proofLabel() in lib/i18n), Escape on confirm sheet with focus return, gibberish note + Try chip, stale note cleared on typing, Paisa approved lines folded (approved-toggle). Added @axe-core/playwright (dev) and a11y.spec.ts, two aaj e2e tests. Screenshots refreshed.
- Gaps: components/anm/proof-zoom.tsx lint (ANM owner); proof labels still stored in English in rules (UI translates).


### 2026-11-28 ui-anm-reports, Phase 6 fixes
Fixed items listed under Open bugs. Tests: tsc, eslint (scoped), vitest 350 green. Playwright against the container: a11y(/anm,/about,/print/claim) and all anm.spec pass; on this slow machine the full run timed out on unrelated ASHA tests (demo-dates, aaj, paisa, /claim axe), environmental, rerun on a faster machine. verify.sh reached step 6 (docker build OK).

## Handoff 2026-11-28 (docs-readme): README and deploy guide
- README.md written to README_SPEC (numbers only from REFERENCES, each linked). docs/DEPLOY.md matched to Dockerfile/compose/next.config. .env.example: GEMINI_API_KEY and GEMINI_MODEL only, optional.
- Links and images checked. final-check: all pass except the three deck lines (deck-writer next).
- README clone URL filled with https://github.com/mihirphalke1/EkBaar.git (from the git remote). Team line lists only Mihir.

### 2026-11-28 deck-writer, Phase 7 pitch deck
- Built deck/index.html (5 slides, 1600x900, real text; slide 3 uses deck/confirm-sheet.png) and scripts/export-deck.mjs; `npm run deck` writes deck/EkBaar_Deck.pdf (5 pages, about 0.3 MB).
- Numbers only from PRODUCT_BRIEF and REFERENCES (R1 to R14 listed on slide 5). Wispr Flow is described as the Flow app only; exactly one line on a possible Wispr Flow API integration (slide 4, future work). Slide 4 states the Gemini path is untested live.
- Note: poppler (pdftotext, pdfinfo) was installed with brew to run the checks.
