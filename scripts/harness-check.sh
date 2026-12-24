#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export NEXT_TELEMETRY_DISABLED=1
export NILE_DEMO_MODE=true
export NILE_ALLOW_LIVE_SEARCH=false
export NILE_SQLITE_PATH="/tmp/nile-harness.sqlite"
PORT=4317
BASE="http://127.0.0.1:${PORT}"
echo "[NILE HARNESS] 1/4 Typecheck workspace packages..."
pnpm typecheck
echo "[NILE HARNESS] 2/4 Build the Next.js application..."
pnpm build
cleanup(){ if [[ -n "${SERVER_PID:-}" ]]; then kill "$SERVER_PID" 2>/dev/null || true; wait "$SERVER_PID" 2>/dev/null || true; fi; }
trap cleanup EXIT
pnpm --filter @nile/web exec next start --port "$PORT" >/tmp/nile-harness-server.log 2>&1 &
SERVER_PID=$!
for _ in $(seq 1 90); do
  if curl -fsS "$BASE/api/health" >/dev/null 2>&1; then break; fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then cat /tmp/nile-harness-server.log; exit 1; fi
  sleep 1
done
curl -fsS "$BASE/api/health" >/dev/null || { cat /tmp/nile-harness-server.log; echo "NILE did not start"; exit 1; }
echo "[NILE HARNESS] 3/4 Run API smoke tests..."
NILE_BASE_URL="$BASE" node scripts/smoke-test.mjs
echo "[NILE HARNESS] 4/4 Run benchmark sanity suite..."
NILE_API_BASE="$BASE" node bench/run_bench.mjs --limit 10 --out bench/latest-run.md
echo "[NILE HARNESS] All configured gates passed."
