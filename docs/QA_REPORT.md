# QA report, Phase 6 (2026-11-28, qa-verifier)

Environment: Docker build on :3000, no .env, no keys. Browser tests use Playwright chromium; screenshots in docs/screenshots/qa/. Axe-core was run from a scratch folder (nothing added to package.json).

## Checks
| # | Check | Result |
|---|---|---|
| 1 | bash scripts/verify.sh (tsc, unit, compose, fresh up, data-app, /api/extract engine rules, 19 e2e) | PASS, VERIFY_OK, 18 s with cached layers |
| 2 | scripts/final-check.sh | FAIL (expected: README, deck PDF x3 are Phase 7). One unexpected: "No Aadhaar fields" (see P1-2) |
| 3 | Fresh no-key start, fresh browser context, port 3000 shows EkBaar | PASS |
| 4 | Golden path with ?demoToday=2026-11-27 (1,000/850/150 then 2,300/850/1,450) | PASS |
| 5 | Golden path with ?demoToday=2026-12-15 | PASS |
| 6 | Golden path with ?demoToday=2026-12-01, 12-05, 2027-01-02 | FAIL, ends 1,300/850/450 (P1-1) |
| 7 | Golden path with no param on 2026-11-28 to 30, 12-01..05, 12-31 | FAIL (P1-1) |
| 8 | Horizontal scroll at 360x740, 390x844, 1366x768 on /, /registers, /claim, /anm, /print/claim, /about | PASS, 0 px everywhere |
| 9 | Tap targets >= 48 px (UI_SPEC) / 44 px | FAIL, header toggles are 40 px tall (P2-1); /about reference links 27 px (P2-2) |
| 10 | Axe at 390 px | FAIL, color-contrast serious on sync badge and secondary text, label-content-name-mismatch on "Paisa dekhein" link (P1-3) |
| 11 | Console errors online (all routes, 3 sizes) | PASS, none |
| 12 | Hindi/Marathi key completeness (285 keys each, none missing) | PASS |
| 13 | English leaking in mr/hi | Minor (P2-3) |
| 14 | Ambiguous name, unknown name, Hb 25, Hb 6.5 (only REFERRAL_TEXT shown), empty input | PASS |
| 15 | Offline after load: parse and save work, badge "Offline, 1 baaki", reload works (service worker), back online badge clears | PASS |
| 16 | Reset demo data (confirm dialog) | PASS |
| 17 | Forbidden words in rendered UI (hi, mr, en; 8 routes) | PASS, none rendered. Source has "treatment" in lib/rules/catalog.ts en text and proof label, not shown in the checked views (P2-4) |
| 18 | Print disclaimer on every print view | PASS (claim, anc, hbnc checked here; all 5 in e2e) |
| 19 | No Aadhaar/bank/phone data in seed or UI | PASS (only a "no Aadhaar" sentence in about copy) |
| 20 | No Claude/AI-tool mention in code/copy | PASS |
| 21 | data-app="ekbaar", port 3000 | PASS |
| 22 | /api/extract with no key says engine "rules"; mic unsupported message | PASS (verify.sh, aaj e2e) |
| 23 | npx eslint . | FAIL, 22 errors, 2 warnings (P1-4) |

## Sunita test (ASHA screens, hi default)
| Screen | 1 one hand | 2 one line | 3 fix | 4 saved/money | 5 offline | 6 language | 7 respect |
|---|---|---|---|---|---|---|---|
| Aaj | PASS | PASS | PASS | PASS toast + chip | PASS | PASS (hi is Hinglish by design) | PASS |
| Confirm sheet | PASS | PASS | PASS one tap | PASS | PASS | PASS | PASS |
| Registers | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Paisa | PASS | FAIL: long cards, 2 prompts before proofs | PASS | PASS | PASS | FAIL in mr: proof label English | PASS |
Vandana (ANM, /anm): PASS, quote next to amount, proof zoom, approve blocked without proof. Contrast issues apply (P1-3).

## Bugs

### P0
None found. Hb < 7 shows only REFERRAL_TEXT; all non-negotiables checked above hold.

### P1
1. Date dependence (owner: scaffold-release, with rules-engine). Repro: open /claim?demoToday=2026-12-01 (or 12-05, 2027-01-02, or no param with the clock on 2026-12-01..05), tap "Haan, ho gaya" on Ravi Wagh, then run the golden path. Expected 2,300/850/1,450. Actual 1,300/850/450 because Ravi's TB event is dated tbExpectedEndDate (T-3), which falls in the previous month. Also: Paisa BEFORE the demo shows 1,000/850/150 only with a pin or on 12-01..12-15; with no param on 2026-11-28..30 it shows 1,300/850/450 (an extra HBNC line for Kavita Dhodi appears) and on 12-31 shows 1,500. Judges in December see wrong numbers on some days. Fix idea: anchor the seed to a fixed demo day (e.g. first run pins settings.demoToday to the 15th of the current month) or date the suggested TB event today and keep all seed offsets inside the month.
2. final-check "No Aadhaar fields" fails (owner: ui-anm-reports). lib/i18n/hi.ts:278 and en.ts:280 (about.trust.3) contain the word "Aadhaar" in a negation. Reword to "no ID, bank or phone numbers" (script greps app, components, lib).
3. Accessibility (owner: ui-asha). Axe color-contrast (serious) on sync-badge text, tab triggers on /registers, status chips on /claim and /anm; label-content-name-mismatch on the "Paisa dekhein" link (aria-label differs from visible text). Fix contrast tokens and make aria-label contain the visible text.
4. eslint 22 errors (owner: ui-asha for components/app/page, parser-voice for lib/speech.ts and tests): react-hooks/refs in app/page.tsx, claim/page.tsx, use-voice.ts, app-provider.tsx, money-meter, coach-card, claim-line, proof-zoom; no-explicit-any in lib/speech.ts (6), tests/unit/parser-harness.ts, parser-speech.test.ts; rules-of-hooks in tests/e2e/fixtures.ts (Playwright `use`, rename or disable for that line).

### P2
1. Header controls (language, role, info) are 40 px high; UI_SPEC says 48 px (components/lang-toggle.tsx, role-switch.tsx; ui-asha).
2. /about reference links 27 px high (ui-anm-reports).
3. English leaking in Marathi: "Hava: MCP card immunisation page" proof label (seed wording, rules-engine/scaffold-release), the Hinglish sample chip "Aaj Rekha Pawar ka ..." on Aaj in mr mode, English quote and references on /about, Latin village/ASHA names (acceptable). ui-asha / ui-anm-reports.
4. "treatment" appears in lib/rules/catalog.ts en strings and the proof label "Nikshay outcome or treatment card". Not seen in the UI today but a scan of Paisa lines for a TB claim (en) could show it. Reword to "TB course" (rules-engine).
5. Escape does not close the confirm sheet (components/confirm-sheet.tsx, ui-asha); "Hata dein" works.
6. Gibberish input ("kuch bhi random bakwas") gives no message; the stale "Pehle kuch boliye ya likhiye." text can linger after typing (app/page.tsx, ui-asha). Empty input message works.
7. Paisa screen is long on a phone (two unclaimed cards above proofs); consider collapsing after the first (ui-asha).
8. Axe on print/about: no main landmark, scrollable region on /print/claim not focusable (ui-anm-reports).
9. Offline test logs ERR_INTERNET_DISCONNECTED console errors for the sync call (expected, could be silenced).

## Re-check 2026-11-28
Server: Docker build on :3000 from the PM's VERIFY_OK run (32 e2e, 350 unit; eslint clean per PM). Checks re-run by hand with Playwright (scratch scripts, nothing added to the repo).

| Item | Status | Evidence |
|---|---|---|
| P1-1 date dependence | FIXED | ?demoToday=2026-12-01, 2027-01-02 and no param: Paisa 1,000/850/150 before, golden path 1,300 after visits, 2,300/850/1,450 after Ravi and proof. demo-dates.spec.ts covers 5 cases. |
| P1-2 "No Aadhaar fields" | FIXED | final-check line PASS; grep of app, components, lib, public/seed finds no Aadhaar, 12-digit or 10-digit numbers. |
| P1-3 axe | FIXED | axe (wcag2a, wcag2aa, best-practice) at 390 px: /, /registers, /claim, /about 0 violations. /anm: region (moderate) only. /print/claim: region (moderate), empty-table-header (minor). No serious or critical. |
| P1-4 eslint | FIXED | PM ran npx eslint . clean. |
| P2-1 header toggles 48 px | FIXED | Scan of all links, buttons, inputs, tabs at 390 px on 5 routes: none under 44 px (only the hidden 1x1 file input on /claim). |
| P2-2 /about links | FIXED | same scan, 0 small targets on /about. |
| P2-3 English in Marathi | MOSTLY FIXED | Marathi / , /claim, /registers, /anm show Marathi (try chip, proof labels, quote now Marathi). Left: /print/* is bilingual by design (NHM wording, "Print / Save PDF", Month: November 2026), /about reference titles (proper names), Latin names. |
| P2-4 "treatment" | FIXED | grep of app, components, lib: only the FORBIDDEN_WORDS list in lib/safety.ts. No rendered hit in hi/mr/en on 8 routes. |
| P2-5 Escape closes sheet | FIXED | Playwright: sheet visible, Escape pressed, sheet hidden. |
| P2-6 gibberish message | FIXED | "kuch bhi random bakwas" shows "Visit samajh nahi aaya. Naam aur sev..." |
| P2-7 Paisa long | FIXED per ui-asha (approved lines collapsed); not re-measured. |
| P2-8 print/about landmarks | MOSTLY FIXED | /about axe clean; /print/claim and /anm still flag "region" (moderate, best-practice only) and an empty table header on /print/claim. |
| P2-9 offline console errors | NOT RE-TESTED, cosmetic. |

Non-negotiable scan: forbidden words (anaemia, diagnosis, treatment, Aadhaar, Claude, Gemini, LLM) in rendered UI for hi, mr, en on 8 routes: none. Print disclaimer present on all print views in all languages. Hb < 7 referral-only covered by the unit and e2e suite (green). No Claude/AI tool mention in code or copy (grep clean). data-app="ekbaar" and port 3000 confirmed. Console errors online on 6 routes: none. final-check.sh: PASS on verify, git history, single author, .env, compose, code size, Aadhaar, secrets; FAIL only on README and the 3 deck PDF lines (Phase 7).

### Final counts
- P0: 0
- P1: 0
- P2 open: 2
  - P2-A axe "region" moderate on /anm and /print/claim, empty table header on /print/claim (ui-anm-reports; components/anm, app/print/claim).
  - P2-B /print/* shows English labels in Marathi mode (bilingual by design; confirm intent) and "AI key set nahi hai" appears in the Aaj offline-parser notice; consider wording "online helper" (ui-asha, lib/i18n).
- No new regressions found.

## Release check 2026-11-28
Server: fresh `docker compose down`, then verify.sh (rebuilds and starts compose on :3000, no .env). Hand scripts (Playwright, scratch, not in repo) in a clean context at 390x844, real clock (no demoToday). Screenshots: docs/screenshots/qa/release-*.png.

| Check | Status | Evidence |
|---|---|---|
| verify.sh | PASS | VERIFY_OK, 32 e2e passed in 19.8 s, no slow startup |
| final-check.sh | PASS | ALL CHECKS PASSED. Ready to submit. |
| Golden path per DEMO_SCRIPT | PASS | Reset (1,000), sentence, 2 cards (Rekha Pawar, Meena Bhoir), 1,300 after saves, ANC 4 row filled, HBNC "6 mein se 2 hue", Ravi Haan ho gaya, proof on Rekha, 2,300 / 850 / 1,450, ANM quote contains "Hb 9.8", approve 1,150, /print/claim disclaimer and grand 2,300. No console errors. |
| Exact on-screen labels | PASS (1 note) | All found: Samjho, Haan sahi hai, Nahi badlo, Phir se sunein, nav, unclaimed card text, Haan ho gaya, Abhi nahi, ANM ko bhejein, Demo data wapas karein, Haan naya karein, Aazmaiye, Claim print karein. "Mera is mahine ka kitna bana?" is a typed or spoken question, not a label (works: answers "Is mahine ka total..."). |
| Read-back hi + en voices | PASS | Spoken text Devanagari ("रेखा पवार, चौथा एएनसी। बीपी एक सौ दस बाय सत्तर, एचबी नौ दशमलव आठ। सही है?"), voice hi-IN. Replay works. |
| Read-back only en-US | PASS | Nothing spoken; toast "Is phone mein Hindi awaaz nahi hai..." shown. |
| Hb 6.5 read-back | PASS (note) | Banner shows only the fixed referral text. Spoken line is the card read-back (name, ANC, BP, "एचबी छह दशमलव पाँच") plus REFERRAL_SPOKEN. No advice words. See P2-C. |
| README links and claims | PASS | All relative links and images exist; run command `docker compose up`; no Wispr Flow API / WISPR_API_KEY / transcribe / Claude mentions; numbers (10.40 lakh, 70,267, Rs 250/100/300, Rs 150-200, Rs 3,500, ranges) match PRODUCT_BRIEF and REFERENCES. |
| Deck PDF | PASS (note) | 5 pages, 1,086 words extractable, R1 to R14 present, exactly one "Wispr Flow API" line (slide 4). Numbers match REFERENCES. "$12 to $15 a month" comes from DECK_SPEC, not REFERENCES (P2-D). |
| git authorship | PASS | 29 commits, one author Mihir Phalke, no trailers. |

### New findings
- P0: none. P1: none.
- P2-C (spoken Hb < 7): the read-back voice reads the entered Hb number and BP before the referral line, not the referral line alone. The screen shows only the fixed text. Strictest reading of non-negotiable 5 is "only fixed referral text"; confirm intent. Repro: type "Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 6.5" with a hi-IN voice. File: lib/speech-text.ts (line ~202).
- P2-D (deck): slide 4 Wispr Flow price "$12 to $15 a month, lower India pricing" has no R-number source. Remove or source. File: deck/index.html, then npm run deck.
- P2-E: verify.sh's e2e run rewrites tracked docs/screenshots/hbnc.png (working tree shows it modified). Not a bug, but do not commit unless wanted.
- Carried: P2-A (axe region on /anm, /print/claim), P2-B (/print/* bilingual in Marathi).
- DEMO_SCRIPT mismatches: none blocking. Step "tap Rekha's line to show Hb 9.8": the quote shown is the whole sentence containing Hb 9.8 (acceptable). Note that the demo needs the "Reset" first; without it, the first-run coach card shows ("coach-ok").
