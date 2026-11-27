#!/usr/bin/env bash
# Run ONCE yourself right after copying the kit into the repo.
# Usage: bash scripts/setup-git.sh "Mihir Mahesh Phalke" "your-github-email@example.com" [--keep-tooling-local]
# --keep-tooling-local: keeps the build-tool files (CLAUDE.md, .claude/, KICKOFF_PROMPTS.md, START_HERE.md,
# STARTER_PROMPT.md, LOGS.md, docs/BUILD_PLAN.md, docs/STATE.md, docs/QA_REPORT.md) out of git via .git/info/exclude.
set -e
NAME="${1:-Mihir Mahesh Phalke}"
EMAIL="$2"
if [ -z "$EMAIL" ]; then
  echo "Usage: bash scripts/setup-git.sh \"Mihir Mahesh Phalke\" \"your-github-email\""
  echo "Use the email that is on your GitHub account so commits show your avatar."
  exit 1
fi
git config user.name "$NAME"
git config user.email "$EMAIL"
git config core.hooksPath .githooks
chmod +x .githooks/commit-msg scripts/*.sh
echo "Git identity: $(git config user.name) <$(git config user.email)>"
echo "Hooks path:   $(git config core.hooksPath)"
if [ "$3" = "--keep-tooling-local" ]; then
  for f in CLAUDE.md .claude/ KICKOFF_PROMPTS.md START_HERE.md STARTER_PROMPT.md LOGS.md docs/BUILD_PLAN.md docs/STATE.md docs/QA_REPORT.md; do
    grep -qxF "$f" .git/info/exclude 2>/dev/null || echo "$f" >> .git/info/exclude
  done
  echo "Tooling files kept local (listed in .git/info/exclude)."
fi
echo "Done. Every commit in this repo will be authored by you, with AI trailers stripped."
