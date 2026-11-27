# Prompts to paste into Claude Code

Start with the prompt in STARTER_PROMPT.md (it replaces Prompts 0 and 1 below). After that you mostly need `continue` or `/resume`. Slash commands live in `.claude/commands/`; if a slash command does not show up, paste the long version underneath it.

---

## Prompt 0: health check (first session, takes 1 minute)
```
Read CLAUDE.md and docs/STATE.md. Do not build anything yet. Check and report:
1) claude --version, node -v (need 20.9+), npm -v, docker compose version, and whether Docker is running;
2) git config user.name, user.email and core.hooksPath (must be .githooks);
3) that .claude/settings.json loaded (attribution empty, acceptEdits mode);
4) that all 8 subagents in .claude/agents are available.
List anything I must fix, in one short checklist.
```

## Prompt 1: start autopilot
```
/autopilot
```
Long version if the slash command is missing:
```
You are the Project Manager for EkBaar. Read CLAUDE.md, docs/STATE.md and docs/BUILD_PLAN.md. Starting from the first phase not marked DONE, run each phase in order through Phase 8. For each phase: write a short plan into docs/STATE.md, delegate tasks to the named subagent one at a time with precise briefs and acceptance criteria, verify their claims yourself by running the tests, send failures back with exact errors (max 3 loops), run qa-verifier where BUILD_PLAN says, mark the phase DONE, and commit only via `bash scripts/commit.sh "<message>"`. Pause only at MIHIR CHECK points, before hitting a usage limit (run /handoff first), or if a non-negotiable in CLAUDE.md cannot be met. Keep your messages to me short.
```

## When it pauses at a MIHIR CHECK
Look at what it asks, then type:
```
continue
```
or give feedback in one message, for example:
```
Feedback from C2: the Bolo box should be taller on my phone, the money meter number is too small, and Marathi toggle missed the bottom nav labels. Fix these with ui-asha, then continue.
```

## After a usage limit, a crash, or the next day
```
/resume
```
Long version:
```
Read docs/STATE.md fully, run git log --oneline -10, npx tsc --noEmit and npx vitest run --reporter=dot, then continue the current phase exactly where STATE.md says. Do not redo finished work. Then continue autopilot.
```

## Before you close the laptop or when usage is near the limit
```
/handoff
```

## Run one phase only
```
/phase 4
```

## Fix something you noticed
```
Bug: <what you did> -> <what happened> -> <what you expected>. Screen: <route>. Send it to the owning subagent, add a regression test, run /verify, commit.
```

## UI polish pass (use once after Phase 5 if you have quota)
```
Use ui-asha and then ui-anm-reports for a polish pass against docs/UI_SPEC.md sections 1, 2 and 6. Take 390x844 and 1366x768 screenshots of every screen first, list the 10 most visible problems (spacing, alignment, hierarchy, inconsistent colours, English-only strings, small tap targets, janky animations), fix them, take new screenshots into docs/screenshots/, run /verify, commit.
```

## Deck and README only (if Phase 7 needs a redo)
```
Use docs-readme to rewrite README.md exactly per docs/README_SPEC.md, then deck-writer to rebuild the 5-slide deck per docs/DECK_SPEC.md and export deck/EkBaar_Deck.pdf. Show me pdftotext output of page 1. Commit.
```

## Final
```
/ship
```

## Optional: test the Wispr Flow API mic (after you put WISPR_API_KEY in .env)
```
Restart with docker compose up --build -d. Check GET /api/transcribe reports enabled. Generate a short 16 kHz WAV test clip with the browser recorder in a Playwright test (or ask me to record one in the app), send it through /api/transcribe, and log the engine, transcript and latency in LOGS.md. Do not send more than 5 test clips; my credits are limited.
```

## Optional: check the parser with Gemini
Put your key in `.env` (Claude cannot read .env, by design), then:
```
Restart the container with docker compose up --build -d and call /api/extract with the golden sentence. Show me the engine field and the extracted JSON. Then run the parser fixtures through the Gemini path and print accuracy per language next to the rule parser's accuracy.
```
