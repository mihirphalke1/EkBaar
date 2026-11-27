#!/usr/bin/env bash
# Definition of done for runtime changes. Mirrors how the judges start the app:
# no .env, no keys, `docker compose up`, then open the port declared in docker-compose.yml.
# Extend this script if needed, but keep every check below.
set -e
cd "$(dirname "$0")/.."

restore_env() { [ -f .env.verify-bak ] && mv .env.verify-bak .env || true; }
trap restore_env EXIT
[ -f .env ] && mv .env .env.verify-bak

echo "1/6 Type check"
npx tsc --noEmit

echo "2/6 Unit tests"
npx vitest run --reporter=dot

echo "3/6 Compose file declares port 3000 and needs no env_file"
docker compose config | grep -q '3000' || { echo "Port 3000 not declared"; exit 1; }
if grep -q 'env_file' docker-compose.yml; then echo "env_file breaks start without .env"; exit 1; fi

echo "4/6 Fresh docker compose up with no .env and no keys"
docker compose down -v >/dev/null 2>&1 || true
GEMINI_API_KEY= docker compose up --build -d
for i in $(seq 1 90); do
  curl -sf http://localhost:3000 >/dev/null && break
  sleep 2
done
curl -sf http://localhost:3000 >/dev/null || { echo "App did not respond on :3000"; docker compose logs --tail=80; exit 1; }

echo "5/6 Port 3000 shows EkBaar, not a default page"
curl -s http://localhost:3000 | grep -q 'data-app="ekbaar"' || { echo "Marker data-app=\"ekbaar\" missing"; exit 1; }
curl -s -X POST http://localhost:3000/api/extract -H 'content-type: application/json' \
  -d '{"text":"Aaj Rekha Pawar ka chautha ANC hua, BP 110 by 70, Hb 9.8"}' | grep -q '"engine":"rules"' \
  || { echo "/api/extract did not fall back to rules without a key"; exit 1; }

echo "6/6 End-to-end tests against the container"
PLAYWRIGHT_BASE_URL=http://localhost:3000 npx playwright test --reporter=line

echo "VERIFY_OK"
