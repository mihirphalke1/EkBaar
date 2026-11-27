# STATE (always read first, always update last)

## Status
| Phase | Owner | Status | Date | Notes |
|---|---|---|---|---|
| 1 Foundation | scaffold-release | DONE | 2026-11-27 | Next.js shell, Dexie + seed (40 beneficiaries), PWA, Docker, /api/extract + /api/sync stubs; VERIFY_OK. Awaiting MIHIR CHECK C1. |
| 2 Rules engine | rules-engine | TODO | | |
| 3 Parser and extraction | parser-voice | TODO | | Rule parser, /api/extract (Gemini + fallback), lib/speech.ts (Web Speech only), lib/safety.ts |
| 4 ASHA experience | ui-asha | TODO | | |
| 5 Money, ANM, reports | ui-asha, ui-anm-reports | TODO | | |
| 6 Hardening and polish | qa-verifier + owners | TODO | | |
| 7 README, deck, demo | docs-readme, deck-writer | TODO | | |
| 8 Release | PM | TODO | | |

## Current phase
Phase 1 Foundation (scaffold-release), started 2026-11-27.
1. create-next-app (TS, App Router, Tailwind, output standalone), shadcn init, tokens stub.
2. Root layout with data-app="ekbaar", next/font Mukta, light theme only.
3. Dexie schema (lib/db.ts), seed JSON per SEED_SPEC with relative dates, seed loader + reset.
4. PWA manifest + simple service worker.
5. API stubs: /api/extract {engine:"rules",kind:"empty"}, /api/sync. (Wispr Flow is used as the app only, so there is no Wispr server route.)
6. Dockerfile (node 22 alpine, standalone) + docker-compose.yml on port 3000, works with no .env; .env.example.
7. Vitest + Playwright config with one smoke test each.
Acceptance: bash scripts/verify.sh prints VERIFY_OK with no .env; home shows EkBaar shell and seeded beneficiary count.

## Public APIs (owners keep these current)
- lib/db: `getDb()` lazy Dexie singleton (`EkBaarDB`, db name "ekbaar"); tables beneficiaries, events, claimLines, proofs, syncQueue, settings (id "main"); types Beneficiary, VisitEvent, ClaimLine, Proof, SyncItem, Settings exported. lib/seed: `ensureSeeded(db,pin?)` (first load only), `resetDemoData(db,pin?)`, `seedDatabase`. lib/dates: `resolveOffset("T-7", today)`, `demoToday(pin)`.
- lib/rules:
- lib/parser / lib/extract:
- lib/speech / lib/safety:

## Decisions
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

## History
