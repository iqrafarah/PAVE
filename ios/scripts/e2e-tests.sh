#!/bin/zsh
# End-to-end tests of the iOS app (PAVEUITests): the real app, tapped and typed through by XCUITest, against a local
# Supabase with the production schema and a fake OpenRouter behind Ayla (no key, no cost, the same answer every time).
# See docs/e2e.md.
#
#   ios/scripts/e2e-tests.sh                       every route on iPhone 17 and the closed iPhone Duo
#   ios/scripts/e2e-tests.sh SignInTests           one route (a class in PAVEUITests)
#   E2E_DEVICES=iphone ios/scripts/e2e-tests.sh    one device (iphone or duo)
#
# Afterwards docs/e2e/<device>/<route>/ holds a screenshot per step and a video of the route, and docs/e2e/results.json
# what passed. Docker must be running.
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
CLI="npx -y supabase@2.122.1"
FAKE_PORT=55399
ENV_FILE="$ROOT/shared/supabase/functions/.env"
OUT="$ROOT/docs/e2e"
WORK="${TMPDIR:-/tmp}/pave-e2e"
ONLY="$1"
DEVICES=(${=${E2E_DEVICES:-iphone duo}})

docker info >/dev/null 2>&1 || { echo "Start Docker first."; exit 1; }
mkdir -p "$WORK" "$OUT"

# The local edge functions talk to the fake OpenRouter. A real key in .env (for the evals) is kept aside and put back.
if [ -f "$ENV_FILE" ] && ! grep -q "host.docker.internal:$FAKE_PORT" "$ENV_FILE"; then cp "$ENV_FILE" "$WORK/env.backup"; fi
printf '%s\n' "# Local only (git-ignored), written by ios/scripts/e2e-tests.sh." "OPENROUTER_API_KEY=fake-key" \
  "OPENROUTER_BASE_URL=http://host.docker.internal:$FAKE_PORT/api/v1" > "$ENV_FILE"
node "$ROOT/ios/scripts/fake-openrouter.mjs" > "$WORK/fake-openrouter.log" 2>&1 &
FAKE_PID=$!
cleanup() {
  kill $FAKE_PID 2>/dev/null || true
  if [ -f "$WORK/env.backup" ]; then mv "$WORK/env.backup" "$ENV_FILE"; fi
}
trap cleanup EXIT INT TERM

cd "$ROOT/shared"
${=CLI} stop >/dev/null 2>&1 || true
# On a busy Mac a container can miss its health check on the first start; a second start then works.
${=CLI} start >/dev/null || { ${=CLI} stop >/dev/null 2>&1; ${=CLI} start >/dev/null; }
echo "Local Supabase and the fake OpenRouter run."

# Own simulators, so other projects on this Mac never use the same one during a run.
simulator() {
  local name="$1" type="$2" runtime="$3"
  local id=$(xcrun simctl list devices | grep "$name (" | grep -oE "[0-9A-F-]{36}" | head -1)
  [ -z "$id" ] && id=$(xcrun simctl create "$name" "$type" "$runtime")
  xcrun simctl boot "$id" 2>/dev/null || true
  xcrun simctl bootstatus "$id" -b >/dev/null 2>&1
  xcrun simctl ui "$id" appearance light
  xcrun simctl status_bar "$id" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 2>/dev/null || true
  echo "$id"
}

cd "$ROOT/ios"
# Built once for every simulator; each route then runs on its own, with a video around it.
xcodebuild build-for-testing -project PAVE.xcodeproj -scheme PAVE-E2E -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$WORK/build" 2>&1 | grep -E "error:|\*\* TEST BUILD" || true
ROUTES=(${=${ONLY:-$(cd PAVEUITests && ls *Tests.swift | sed 's/\.swift$//' | tr '\n' ' ')}})

echo '[' > "$WORK/results.json"
FIRST=1
for device in $DEVICES; do
  case $device in
    iphone) ID=$(simulator "PAVE E2E iPhone" com.apple.CoreSimulator.SimDeviceType.iPhone-17 com.apple.CoreSimulator.SimRuntime.iOS-27-0); DISPLAY_FLAG="" ;;
    duo) ID=$(simulator "PAVE E2E Duo" com.apple.CoreSimulator.SimDeviceType.iPhone-Duo com.apple.CoreSimulator.SimRuntime.iOS-27-2-iPhone19-4); DISPLAY_FLAG="--display=1" ;;
  esac
  for route in $ROUTES; do
    RESULT="$WORK/$device-$route.xcresult"
    rm -rf "$RESULT"
    xcrun simctl io "$ID" recordVideo ${=DISPLAY_FLAG} --codec=h264 --force "$WORK/$device-$route.mp4" >/dev/null 2>&1 &
    REC=$!
    set +e
    xcodebuild test-without-building -project PAVE.xcodeproj -scheme PAVE-E2E -destination "id=$ID" -derivedDataPath "$WORK/build" \
      -resultBundlePath "$RESULT" -only-testing:"PAVEUITests/$route" 2>&1 | tee "$WORK/$device-$route.log" | grep -E "Test Case|error:"
    set -e
    kill -INT $REC 2>/dev/null; wait $REC 2>/dev/null || true
    JSON=$(node "$ROOT/ios/scripts/e2e-export.mjs" "$RESULT" "$OUT/$device" "$device" "$WORK/$device-$route.mp4")
    [ $FIRST = 1 ] || echo ',' >> "$WORK/results.json"
    echo "$JSON" >> "$WORK/results.json"
    FIRST=0
  done
done
echo ']' >> "$WORK/results.json"
node "$ROOT/ios/scripts/e2e-export.mjs" --summary "$WORK/results.json" "$OUT/results.json"
echo "Done: docs/e2e/ (screenshots, videos, results.json)."
