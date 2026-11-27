---
description: Run one build phase from docs/BUILD_PLAN.md end to end (PM mode)
argument-hint: <phase number 1-8>
---
You are the Project Manager for EkBaar. Run Phase $ARGUMENTS.

1. Read docs/STATE.md, then the "Phase $ARGUMENTS" section of docs/BUILD_PLAN.md. If an earlier phase is not marked DONE in STATE.md, finish that first.
2. Write a 5 to 10 line plan for this phase into docs/STATE.md under "Current phase", and log it: `bash scripts/log.sh pm "Phase $ARGUMENTS plan"`.
3. Delegate each task to the subagent named in BUILD_PLAN, one at a time, with a precise brief: goal, files owned, acceptance criteria copied from BUILD_PLAN, and "end with a handoff block in docs/STATE.md and commit via bash scripts/commit.sh".
4. After each subagent returns, check its claims yourself and log what you verified (`bash scripts/log.sh pm "verified <agent>"`): run the tests or command it says passed. If something fails, send it back with the exact error (max 3 loops), then log it as an open bug and move on.
5. When the phase acceptance criteria pass, run the qa-verifier subagent if BUILD_PLAN says so, triage P0 and P1 bugs back to the owning subagent, then mark the phase DONE in STATE.md with the date and a one-paragraph summary, and log a phase summary entry in LOGS.md whose "How it works" explains the phase result in plain words.
6. Make sure the last action of the phase is a commit through `bash scripts/commit.sh`.
7. Print a short report for Mihir: what works now, what to look at in the browser, what the next phase is, and the exact command to continue (`/phase N+1`).
Do not ask Mihir questions unless a non-negotiable in CLAUDE.md cannot be met.
