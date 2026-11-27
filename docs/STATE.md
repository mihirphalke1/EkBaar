# STATE (always read first, always update last)

## Status
| Phase | Owner | Status | Date | Notes |
|---|---|---|---|---|
| 1 Foundation | scaffold-release | DONE | 2026-11-27 | Next.js shell, Dexie + seed (40 beneficiaries), PWA, Docker, /api/extract + /api/sync stubs; VERIFY_OK. Awaiting MIHIR CHECK C1. |
| 2 Rules engine | rules-engine | DONE | 2026-11-27 | 49 tests green, tsc clean |
| 3 Parser and extraction | parser-voice | TODO | | Rule parser, /api/extract (Gemini + fallback), lib/speech.ts (Web Speech only), lib/safety.ts |
| 4 ASHA experience | ui-asha | TODO | | |
| 5 Money, ANM, reports | ui-asha, ui-anm-reports | TODO | | |
| 6 Hardening and polish | qa-verifier + owners | TODO | | |
| 7 README, deck, demo | docs-readme, deck-writer | TODO | | |
| 8 Release | PM | TODO | | |

## Current phase
Phase 2 Rules engine (rules-engine), started 2026-11-27. (Phase 1 DONE; C1 checked and pushed.)
1. Incentive catalog in lib/rules as typed data, every amount and rule from docs/RULEBOOK.md.
2. Completion rules (ANC 4, HBNC 6 of 6 etc.), eligibility, once-per-pregnancy JSY rule.
3. Claim builder: claim lines from events, missing-proof flags, earned-but-unclaimed detection.
4. monthSummary: total / approved / pending.
5. Unit tests for every rule, plus the demo scenario: 1,000 / 850 / 150 before, 2,300 / 850 / 1,450 after.
Acceptance: all rules tests green; tsc clean.

## Public APIs (owners keep these current)
- lib/db: `getDb()` lazy Dexie singleton (`EkBaarDB`, db name "ekbaar"); tables beneficiaries, events, claimLines, proofs, syncQueue, settings (id "main"); types Beneficiary, VisitEvent, ClaimLine, Proof, SyncItem, Settings exported. lib/seed: `ensureSeeded(db,pin?)` (first load only), `resetDemoData(db,pin?)`, `seedDatabase`. lib/dates: `resolveOffset("T-7", today)`, `demoToday(pin)`.
- lib/rules: see the 2026-11-27 rules-engine handoff below (import from `@/lib/rules`). `deriveClaimLines(events, bens, month, settings?, existing?)`, `mergeClaimLines(stored, derived)`, `monthSummary(lines, proofs, month)`, `findMissingProof(lines, proofs)`, `findUnclaimed(events, bens, today, settings?)`, `findInProgress(...)`, `nextDueVisits(events, bens, today, settings?)`, `CATALOG`, `amountFor(code, area)`.
- lib/parser / lib/extract:
- lib/speech / lib/safety:

## Decisions
- Paisa screen shows two earned-but-not-claimed prompts from the seed: Ravi Wagh TB (demo action) and Meena Bhoir JSY delivery (realistic second prompt; adding her delivery event would add 300 to the month). Demo confirms only Ravi; Ravi's prompt is listed first.
- Vitest test and hook timeout raised to 30 s (cold imports under parallel load caused flaky failures).
- Data lives in the browser (Dexie); server is stateless. Same behaviour on Docker, Vercel, Render.
- Wispr Flow is used as the app only: the phone bubble and the desktop app type into the Bolo and ANM remark textareas (parse after an 800 ms pause). Our mic uses only the browser Web Speech API (hi-IN, mr-IN), with a friendly message if unsupported. All paths feed the same parse(). GEMINI_API_KEY is the only optional key.
- JSY ANC incentive paid once per pregnancy at ANC 4 (interpretation of NHM list; configurable).

## Open bugs
(none yet)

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

## History
