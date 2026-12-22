#!/bin/bash
# Builds and signs dist/SwarmIsland.app from the release binary and Support/Info.plist.
# Usage: bash scripts/app.sh            Build only
#        bash scripts/app.sh --run      Build and open the app
#        bash scripts/app.sh --check    Build, verify the bundle, and prove that the app starts and quits
# Set SIGN_IDENTITY to an Apple Development certificate to keep macOS permissions between builds.
set -euo pipefail
cd "$(dirname "$0")/.."

mode=${1:-}
case "$mode" in
    "" | --run | --check) ;;
    *) echo "usage: app.sh [--run | --check]" >&2; exit 2 ;;
esac

if ! command -v swift >/dev/null; then
    # Without Swift, use the result of the hosted Mac for this commit. docs/agents.md explains it.
    [ "$mode" = --check ] && exec node scripts/hosted-mac.mjs step "Check the app"
    echo "error: this machine has no Swift. Only --check works here." >&2
    exit 1
fi

app=dist/SwarmIsland.app
build=(swift build -c release --arch arm64)
"${build[@]}"
rm -rf "$app"
mkdir -p "$app/Contents/MacOS"
cp "$("${build[@]}" --show-bin-path)/SwarmIslandApp" "$app/Contents/MacOS/SwarmIsland"
cp Support/Info.plist "$app/Contents/Info.plist"
# The hardened runtime refuses the calendar without its entitlement.
codesign --force --options runtime --entitlements Support/SwarmIsland.entitlements \
    --sign "${SIGN_IDENTITY:--}" "$app"
echo "built $app"

if [ "$mode" = --run ]; then
    open "$app"
elif [ "$mode" = --check ]; then
    codesign --verify --strict "$app"
    entitlements=$(codesign --display --entitlements - --xml "$app" 2>/dev/null)
    if [[ "$entitlements" != *com.apple.security.personal-information.calendars* ]]; then
        echo "error: the signature has no entitlement for the calendar" >&2
        exit 1
    fi
    plutil -lint "$app/Contents/Info.plist"

    # Start the binary itself, so that this script stops only its own process.
    "$app/Contents/MacOS/SwarmIsland" &
    pid=$!
    # Ask the job table and not `kill -0`, because macOS can give the number to another process.
    runs() { [ -n "$(jobs -pr)" ]; }
    trap 'if runs; then kill -KILL "$pid"; fi' EXIT
    sleep 3
    if ! runs; then
        status=0
        wait "$pid" || status=$?
        echo "error: the app ended within 3 seconds with status $status" >&2
        exit 1
    fi
    kill -TERM "$pid"
    for _ in 1 2 3 4 5 6 7 8 9 10; do
        runs || break
        sleep 0.1
    done
    if runs; then
        echo "error: the app did not quit within 1 second" >&2
        exit 1
    fi
    status=0
    wait "$pid" || status=$?
    # 143 is the end by SIGTERM.
    if [ "$status" -ne 0 ] && [ "$status" -ne 143 ]; then
        echo "error: the app quit with status $status" >&2
        exit 1
    fi
    echo "the app ran for 3 seconds and quit"
fi
