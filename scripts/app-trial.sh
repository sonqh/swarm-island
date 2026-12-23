#!/bin/bash
# Probe 2
set -uo pipefail
cd "$(dirname "$0")/.."
[ "${GITHUB_ACTIONS:-}" = true ] || { echo "only for a hosted Mac" >&2; exit 2; }
out=$(mktemp -d)
image() { sips -s format jpeg -s formatOptions 70 "$1" --out "$1.jpg" >/dev/null && base64 -i "$1.jpg" | fold -w 4000 | sed "s/^/IMAGE $(basename "$1") /"; }
screen() { screencapture -x "$out/$1.png" && image "$out/$1.png"; }
try() { echo "--- $*"; "$@" 2>&1; echo "exit $?"; }
drive=$out/drive; hand=$out/hand; me=io.github.sonqh.SwarmIsland
swiftc Benchmarks/drive.swift -o "$drive" & swiftc Benchmarks/hand.swift -o "$hand" & wait
press() { echo "--- press $1 / $2"; local p; p=$("$hand" at "$1" "$2") && "$hand" click $p && echo "at $p"; }
mkdir "$HOME/Trial"; echo alpha > "$HOME/Trial/alpha.txt"; echo beta > "$HOME/Trial/beta.txt"
open dist/SwarmIsland.app; sleep 2
: > "$out/note.txt"; open -a TextEdit "$out/note.txt"; sleep 3
"$drive" type "a"; "$drive" type "b"
osascript -e 'tell application "Finder"' -e 'set w to make new Finder window to (POSIX file "'$HOME'/Trial" as alias)' -e 'set current view of w to list view' -e 'set bounds of w to {60, 420, 560, 700}' -e 'end tell'
sleep 2; screen finder; try "$hand" tree com.apple.finder
osascript -e 'tell application "TextEdit" to activate'; open -a TextEdit; sleep 1
try "$hand" front
# drag a file while the shortcut opens the island
p=$("$hand" at com.apple.finder alpha.txt); echo "alpha at $p"
"$hand" down $p; sleep 0.3; "$hand" move 500 300; sleep 0.3
"$drive" key shortcut; sleep 1; screen drag-home; try "$drive" doctor
"$hand" move 750 100; sleep 1.5; screen drag-over; try "$hand" front
"$hand" up 750 100; sleep 0.5; screen dropped; try "$hand" front; try "$drive" type "c"; sleep 3
"$drive" key shortcut; sleep 1; try "$hand" tree $me; screen home2
press $me "Shelf, 1 file" || press $me Shelf; sleep 1; try "$hand" tree $me; screen shelf
"$drive" key escape; sleep 1
"$drive" key shortcut; sleep 1; press $me "Timer, Off" || press $me Timer; sleep 1; try "$hand" tree $me; screen timer
press $me "Custom…"; sleep 1; try "$hand" tree $me
"$drive" key escape; sleep 1
p=$("$hand" at $me SwarmIsland); "$hand" menu $p; sleep 1; screen menu; try "$hand" tree $me
"$hand" key 53; sleep 1
osascript -e 'with timeout of 40 seconds' -e 'tell application "Calendar" to make new calendar with properties {name:"Trial"}' -e 'end timeout' 2>&1 & 
sleep 4; press any Allow; wait; sleep 2; screen calendar-app; try "$hand" tree com.apple.iCal | head -40
osascript -e 'tell application "Calendar" to get name of calendars' 2>&1
