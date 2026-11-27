---
description: Save progress to docs/STATE.md and commit, before a usage limit or /clear
---
Update docs/STATE.md: phase status, what is DONE, what is in progress (file and function level), open bugs, decisions made, and the exact next step. Keep it under 120 lines; move old detail into a "History" section at the bottom in 1-line bullets. Log it with `bash scripts/log.sh pm "checkpoint"` (what is done, what is next). Then run `bash scripts/commit.sh "chore: checkpoint"`. Finally print: "Safe to /clear. Resume with /resume".
