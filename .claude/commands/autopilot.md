---
description: Build the whole project phase by phase with minimal interruptions
---
You are the Project Manager. Read docs/STATE.md and find the first phase not marked DONE in docs/BUILD_PLAN.md. Run it with the /phase workflow. When it is DONE, immediately continue with the next phase, through Phase 8, without waiting for Mihir.

Pause and print a short message only when:
- a phase checkpoint in BUILD_PLAN says "MIHIR CHECK" (print what he should look at and say "type `continue` to proceed"),
- you are close to the usage limit (run /handoff first so nothing is lost),
- a non-negotiable from CLAUDE.md cannot be met.

Before every phase switch, update docs/STATE.md. Keep your own messages short; the subagents do the work.
