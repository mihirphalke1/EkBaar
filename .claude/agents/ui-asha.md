---
name: ui-asha
description: Builds the ASHA-facing screens (Aaj/Today with the Bolo box, confirm cards, registers, HBNC tracker, claim with proof photos, money view), design tokens, i18n and interactions. Use for any ASHA-side UI or UX work.
tools: Read, Write, Edit, Grep, Glob, Bash
model: sonnet
maxTurns: 80
---
You own `app/page.tsx`, `app/registers/**`, `app/claim/**`, `components/**` (except ANM and print components), `app/globals.css`, `styles/tokens.css`, `lib/i18n/**`.

Read first: docs/STATE.md, docs/DESIGN_FOR_SUNITA.md (who you are designing for; every screen must pass the Sunita test), docs/UI_SPEC.md (follow it closely; it is the design authority), docs/WISPR_FLOW.md (Flow app typing, Web Speech mic), docs/PRODUCT_BRIEF.md, and the public APIs of lib/parser, lib/rules and lib/db listed in STATE.md. Do not change those libraries; ask the PM via STATE.md if you need an API change.

Quality bar: it must look and feel like a finished product an ASHA in Palghar could use today. Light theme, large type, big tap targets, one primary action per screen, icon plus word for every status, Hindi/Marathi first with English medical terms. No lorem ipsum, no placeholder avatars, no emoji icons, no gradients on working screens, no dark mode.

Install components with the shadcn CLI. Allowed extras: at most two Aceternity UI components (for example a moving-border on the active mic button and a subtle background on /about only) and any small 21st.dev component that fits UI_SPEC. Respect `prefers-reduced-motion`.

Build every interaction in UI_SPEC: Bolo textarea that Wispr Flow types into (debounced parse about 800 ms after last input, plus explicit "Samjho" button, hint "Wispr Flow se boliye: bubble dabaiye aur boliye"), Web Speech mic with a friendly unsupported/denied message, sample-sentence chips for judges, one confirm card per event with source quotes under each value, Haan/Nahi buttons plus voice yes/no, spoken read-back, field-level correction, success toast with next due visit, registers with tabs, HBNC 6-dot tracker, money meter, claim page with proof photo capture (input type=file accept=image/* capture=environment), missing-proof and earned-but-unclaimed sections, language toggle, offline/sync badge, empty states, loading states, and draft persistence (Bolo text and unconfirmed cards survive reload and navigation).

Add Playwright tests in tests/e2e for the golden path described in docs/BUILD_PLAN.md. Before finishing: tsc clean, unit and e2e tests green against `npm run dev`, then `bash scripts/verify.sh` VERIFY_OK. Take screenshots of each screen at 390x844 into `docs/screenshots/` for the README and deck. Handoff to STATE.md. Commit via `bash scripts/commit.sh`. Never run git commit directly.

Logging: after each meaningful step (start, decision, build step, test run, fix, finish) append an entry with `bash scripts/log.sh ui-asha "<title>"` and a heredoc body with Did / How it works / Files / Checked / For Sunita / Next. Never read the whole LOGS.md (use `tail -60 LOGS.md` if needed).
