#!/usr/bin/env bash
# Appends one entry to LOGS.md without reading the whole file.
# Usage:
#   bash scripts/log.sh <who> "<short title>" <<'LOG'
#   **Did:** ...
#   **How it works:** ...
#   **Files:** ...
#   **Checked:** <command> -> <result>
#   **For Sunita:** ...
#   **Next:** ...
#   LOG
set -e
cd "$(dirname "$0")/.."
WHO="${1:-pm}"; TITLE="${2:-update}"
TS="$(TZ=Asia/Kolkata date '+%Y-%m-%d %H:%M IST')"
[ -f LOGS.md ] || printf '# LOGS\n\nAppend-only build log. Newest at the bottom.\n' > LOGS.md
BODY="$(cat || true)"
{
  printf '\n## %s · %s · %s\n' "$TS" "$WHO" "$TITLE"
  [ -n "$BODY" ] && printf '%s\n' "$BODY"
} >> LOGS.md
echo "logged: $TS $WHO $TITLE"
