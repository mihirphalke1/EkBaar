---
description: Run verify.sh and fix failures until VERIFY_OK (max 3 loops)
---
Run `bash scripts/verify.sh`. If it fails, find the owning area from the failing step (types, unit tests, Docker, marker, extract fallback, e2e), delegate the fix to the owning subagent with the exact error output, and re-run. Stop after 3 loops and record remaining failures in docs/STATE.md under "Open bugs" with repro steps. Never weaken a check in verify.sh to make it pass.
