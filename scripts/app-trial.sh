#!/bin/bash
# Probe: what does a hosted Mac allow?
set -uo pipefail
cd "$(dirname "$0")/.."
[ "${GITHUB_ACTIONS:-}" = true ] || { echo "only for a hosted Mac" >&2; exit 2; }
out=$(mktemp -d)
image() { sips -s format jpeg -s formatOptions 70 "$1" --out "$1.jpg" >/dev/null && base64 -i "$1.jpg" | fold -w 4000 | sed "s/^/IMAGE $(basename "$1") /"; }
screen() { screencapture -x "$out/$1.png" && image "$out/$1.png"; }
try() { echo "--- $*"; "$@" 2>&1 | head -${LINES_MAX:-40}; echo "exit ${PIPESTATUS[0]}"; }
drive=$out/drive
swiftc -O Benchmarks/drive.swift -o "$drive" || exit 1
csrutil status
system_profiler SPDisplaysDataType | grep -i resol
sw_vers
for db in "$HOME/Library/Application Support/com.apple.TCC/TCC.db" "/Library/Application Support/com.apple.TCC/TCC.db"; do
  sudo sqlite3 "$db" "select service,client,auth_value,indirect_object_identifier from access" | grep -iE 'access|post|screen|calend|apple|listen' | head -40
done
ls -d /System/Applications/{TextEdit,Calendar,Mail}.app
open dist/SwarmIsland.app; sleep 3
try "$drive" doctor
try "$drive" leave; sleep 1
screen start
try "$drive" hover; sleep 1
try "$drive" shot "$out/peek.png"; image "$out/peek.png"
LINES_MAX=150 try "$drive" tree
try "$drive" click "SwarmIsland, Click to open Home"; sleep 1
screen home
LINES_MAX=300 try "$drive" tree
try "$drive" key escape; sleep 1
: > "$out/empty.txt"; open -a TextEdit "$out/empty.txt"; sleep 4
try "$drive" type "begin "
try "$drive" key shortcut; sleep 1
try "$drive" key escape; sleep 1
try "$drive" type "end"
try osascript -e 'with timeout of 20 seconds' -e 'tell application "Finder" to get name of startup disk' -e 'end timeout'
try osascript -e 'with timeout of 40 seconds' -e 'tell application "Calendar" to make new calendar with properties {name:"Trial"}' -e 'end timeout'
screen calendar-script
try "$drive" key shortcut; sleep 1
try "$drive" click "Show meetings"; sleep 3
screen calendar-question
