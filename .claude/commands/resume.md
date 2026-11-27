---
description: Resume the build after a usage limit, /clear or a new session
---
Read CLAUDE.md rules (already loaded), then docs/STATE.md fully and `tail -60 LOGS.md`, then the BUILD_PLAN section for the current phase. Run `git status` and `git log --oneline -10` to confirm where the code is. Run `npx tsc --noEmit` and `npx vitest run --reporter=dot` to see the current health. Then continue the current phase exactly where STATE.md says, using the /phase workflow. Do not redo finished work.
