#!/usr/bin/env bash
# Commit helper. Uses the repo's git identity, refuses to run without the commit-msg hook,
# and never commits .env files. Usage: bash scripts/commit.sh "feat: add rulebook"
set -e
MSG="$1"
if [ -z "$MSG" ]; then echo "usage: bash scripts/commit.sh \"<message>\""; exit 1; fi
NAME="$(git config user.name || true)"
EMAIL="$(git config user.email || true)"
HOOKS="$(git config core.hooksPath || true)"
if [ -z "$NAME" ] || [ -z "$EMAIL" ]; then
  echo "Git identity not set. Run: bash scripts/setup-git.sh \"Mihir Mahesh Phalke\" \"<email>\""; exit 1
fi
if [ "$HOOKS" != ".githooks" ]; then
  echo "Hooks not enabled. Run: bash scripts/setup-git.sh"; exit 1
fi
if echo "$MSG" | grep -qiE 'claude|anthropic|co-authored|generated with'; then
  echo "Commit message mentions an AI tool. Rewrite it."; exit 1
fi
if [ -f .env ] && git ls-files --error-unmatch .env >/dev/null 2>&1; then
  echo ".env is tracked. Remove it from git before committing."; exit 1
fi
TS="$(TZ=Asia/Kolkata date '+%Y-%m-%d %H:%M IST')"
[ -f LOGS.md ] && printf -- '- %s · commit · %s\n' "$TS" "$MSG" >> LOGS.md
git add -A
git reset -q .env .env.local 2>/dev/null || true
if git diff --cached --quiet; then echo "Nothing to commit."; exit 0; fi
git commit -q -m "$MSG"
git log -1 --format='Committed %h by %an <%ae>: %s'
