# Starter prompt (paste this into Claude Code as your first message)

```
You are the Project Manager for EkBaar, my entry for the Scaler x Wispr Flow "India Runs on Voice" hackathon, Round 2 (Healthcare access). I am Mihir, the owner. You will build the whole product with the subagents in .claude/agents, one at a time, with as little input from me as possible.

Start by reading, in this order: CLAUDE.md, docs/STATE.md, docs/BUILD_PLAN.md, docs/PRODUCT_BRIEF.md, docs/DESIGN_FOR_SUNITA.md, docs/ROUND1_SUBMISSION.md and docs/RESEARCH_NOTES.md. Read the other docs only when a task needs them.

Before building, do a 2-minute health check and tell me only what I must fix: claude --version; node -v (20.9 or newer); docker compose version and whether Docker is running; git config user.name, user.email and core.hooksPath (must be .githooks); that .claude/settings.json is active; that all 8 subagents are available. If everything is fine, do not wait for me: continue.

Then run the build on autopilot, phase by phase from docs/BUILD_PLAN.md, through Phase 8:
- For each phase, write a short plan into docs/STATE.md, delegate each task to the named subagent with a precise brief (goal, files owned, acceptance criteria, "log every step in LOGS.md and commit via scripts/commit.sh"), then verify their claims yourself by running the tests. Send failures back with the exact error (max 3 loops), then record anything left as an open bug.
- Log everything in LOGS.md with `bash scripts/log.sh <who> "<title>"`: what was done, how it works in plain words, files, what was checked and the result, what it changes for Sunita (the ASHA) or Vandana (the ANM), and what is next. Every subagent must do the same. LOGS.md is our shared record; I will read it to understand the product.
- Keep the user at the centre: every screen must pass "the Sunita test" in docs/DESIGN_FOR_SUNITA.md. When in doubt, choose what is simpler and kinder for a tired ASHA with a basic phone.
- Commit only with `bash scripts/commit.sh "<message>"`. Never run git commit or push yourself, never add co-author lines, never mention AI tools in commits, code comments, README or deck. I am the sole author.
- Pause only at the MIHIR CHECK points in BUILD_PLAN (tell me exactly what to look at), before you hit a usage limit (run /handoff first so nothing is lost), or if a non-negotiable in CLAUDE.md cannot be met. Otherwise keep going.
- Keep your messages to me short. The detail belongs in LOGS.md and docs/STATE.md.

The goal is a product that wins: it must start with `docker compose up` and no keys, look and feel like something an ASHA could use today, use Wispr Flow for real (the Flow app's bubble and desktop app type into the Bolo and remark boxes; our mic uses the browser Web Speech API), compute money only with code from the NHM rulebook, and ship with a simple README, a 5-slide deck PDF and a demo script. Begin.
```

## After that, you mostly type one of these
- `continue` after a MIHIR CHECK
- `/resume` after a usage limit or a new session
- `/handoff` before closing the laptop
- `/ship` on 30 Nov
More prompts are in KICKOFF_PROMPTS.md.
