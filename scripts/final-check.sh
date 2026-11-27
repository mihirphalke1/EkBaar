#!/usr/bin/env bash
# Pre-submission gate. Run before clicking Submit.
set -e
cd "$(dirname "$0")/.."
fail=0
check() { if eval "$2"; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }

check "verify.sh passes"                       "bash scripts/verify.sh >/tmp/verify.log 2>&1 && grep -q VERIFY_OK /tmp/verify.log"
check "No AI attribution in git history"       "! git log --format='%an %ae%n%B' | grep -qiE 'claude|anthropic|co-authored-by'"
check "Single commit author"                   "[ \"\$(git log --format='%ae' | sort -u | wc -l | tr -d ' ')\" = '1' ]"
check ".env not tracked"                       "! git ls-files --error-unmatch .env >/dev/null 2>&1"
check ".env.example exists"                    "[ -f .env.example ]"
check "docker-compose.yml exists"              "[ -f docker-compose.yml ]"
check "README exists and explains the problem" "grep -qi 'ASHA' README.md"
check "Deck PDF exists"                        "[ -f deck/EkBaar_Deck.pdf ]"
check "Deck PDF has extractable text"          "pdftotext deck/EkBaar_Deck.pdf - 2>/dev/null | grep -qi 'EkBaar'"
check "Deck PDF under 10 MB"                   "[ \$(wc -c < deck/EkBaar_Deck.pdf) -lt 10000000 ]"
check "Own code is well over 300 lines"        "[ \$(find app components lib -name '*.ts*' | xargs cat | wc -l) -gt 1500 ]"
check "No Aadhaar fields"                      "! grep -rqi 'aadhaar' app components lib public/seed 2>/dev/null"
check "No secrets committed"                   "! git grep -qE 'AIza[0-9A-Za-z_-]{20,}' && ! git grep -qE 'WISPR_API_KEY=[A-Za-z0-9_-]{16,}'"

if [ $fail -eq 0 ]; then echo "ALL CHECKS PASSED. Ready to submit."; else echo "Fix the FAIL lines before submitting."; exit 1; fi
