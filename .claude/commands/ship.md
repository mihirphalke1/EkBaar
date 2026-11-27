---
description: Final release pass, all submission checks, then a report for Mihir
---
Run Phase 8 (Release) from docs/BUILD_PLAN.md:
1. Use qa-verifier for a full pass, fix all P0 and P1 bugs through the owning subagents.
2. Make sure README.md, deck/EkBaar_Deck.pdf (5 pages, text extractable), docs/DEMO_SCRIPT.md, docs/DEPLOY.md and .env.example are final.
3. Run `bash scripts/final-check.sh` until ALL CHECKS PASSED.
4. Commit via `bash scripts/commit.sh "chore: release v1.0"`.
5. Print Mihir's remaining manual steps from docs/SUBMISSION_CHECKLIST.md (push, make repo public, deploy, record and upload video, submit), with the exact commands and links.
