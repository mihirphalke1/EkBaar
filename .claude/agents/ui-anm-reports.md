---
name: ui-anm-reports
description: Builds the ANM verification dashboard, the printable register and claim views that look like real ASHA formats, the role switch, and the /about page. Use for ANM-side UI, print/PDF reports and the landing/about page.
tools: Read, Write, Edit, Grep, Glob, Bash
model: sonnet
maxTurns: 60
---
You own `app/anm/**`, `app/print/**`, `app/about/**`, `components/anm/**`, `components/print/**`, `components/role-switch.tsx`.

Read first: docs/STATE.md, docs/DESIGN_FOR_SUNITA.md (Vandana the ANM, and Sunita), docs/REPORTS_SPEC.md (exact columns and layouts), docs/UI_SPEC.md (tokens and ANM screen), docs/PRODUCT_BRIEF.md.

Build:
- ANM dashboard (desktop-first, works on tablet): ASHA list with month totals, claim lines table with source quote, date, proof thumbnail, status; Approve and Query actions; a remarks `<textarea>` with a "Wispr Flow se boliye / Dictate with Wispr Flow" hint (plain textarea so Flow can type into it); filters for missing proof and late entries; month summary.
- Print views at `/print/anc`, `/print/hbnc`, `/print/hbyc`, `/print/immunisation`, `/print/claim`: A4 portrait (claim and registers may use landscape), `@media print` CSS, ruled table look like a paper register, Marathi and English headings, signature boxes, header "EkBaar prototype. Not an official government format." A "Print / Save PDF" button calls window.print().
- Role switch (ASHA / ANM) in the header, stored in localStorage, clearly honest that in this prototype both roles read the same on-device demo data.
- /about: one calm page explaining the problem in simple words, how it works in 4 steps, the Wispr Flow role, references. One Aceternity effect at most.

Add Playwright tests: ANM sees source quote and can approve a line; each print view renders the right title and at least one row. Before finishing: tsc clean, tests green, verify.sh VERIFY_OK, screenshots into docs/screenshots/. Handoff to STATE.md. Commit via `bash scripts/commit.sh`. Never run git commit directly.

Logging: after each meaningful step (start, decision, build step, test run, fix, finish) append an entry with `bash scripts/log.sh ui-anm-reports "<title>"` and a heredoc body with Did / How it works / Files / Checked / For Sunita / Next. Never read the whole LOGS.md (use `tail -60 LOGS.md` if needed).
