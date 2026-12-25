#!/bin/bash
# Uses the real app on a hosted Mac: real pointer and key events, made-up files and a made-up calendar.
# It answers questions of macOS and changes settings, so it refuses to run on the Mac of a person.
# Usage: bash scripts/app-trial.sh [rounds]   With a number, it only repeats the calendar question. After bash scripts/app.sh, from .github/workflows/app-trial.yml
# Each check prints `CHECK <key> <Pass|Fail> <what was seen>`. Exit 1 if one failed.
# A cloud session cannot download the images, so the log has them too, in lines that start with IMAGE.
# scripts/trial.mjs starts the workflow, reads these lines and saves the images.
set -uo pipefail
cd "$(dirname "$0")/.."
# Not only GITHUB_ACTIONS, because the Mac of a person can be a runner too.
if [ "${GITHUB_ACTIONS:-}" != true ] || [ "${RUNNER_ENVIRONMENT:-}" != github-hosted ]; then
    echo "error: only for a hosted Mac. On your Mac, use the skill verify-app." >&2
    exit 2
fi

rounds=${1:-}
# Bash would run a command inside a number that it did not check.
case "$rounds" in
    "" | [1-9] | [1-9][0-9]) ;;
    *) echo "error: rounds is a number from 1 to 99" >&2; exit 2 ;;
esac
me=io.github.sonqh.SwarmIsland
images=.build/trial
work=$(mktemp -d)
files=$HOME/Trial
pasted=$HOME/Pasted
results=$work/results
mkdir -p "$images" "$files" "$pasted"
touch "$results"

swiftc Benchmarks/drive.swift -o "$work/drive" &
first=$!
swiftc Benchmarks/hand.swift -o "$work/hand" || exit 1
wait "$first" || exit 1
# `drive` looks for the app beside its own source file, so the place of the program does not matter.
drive() { "$work/drive" "$@"; }
hand() { "$work/hand" "$@"; }

# MARK: Helpers

check() { # key, command that decides, what was seen
    local result=Fail
    if eval "$2"; then result=Pass; fi
    echo "CHECK $1 $result $3" | tee -a "$results"
}
image() {
    screencapture -x "$images/$1.png"
    sips -s format jpeg -s formatOptions 60 "$images/$1.png" --out "$work/$1.jpg" >/dev/null
    base64 -i "$work/$1.jpg" | fold -w 4000 | sed "s/^/IMAGE $1 /"
}
press() { # app, text
    local point
    point=$(hand at "$1" "$2") || return 1
    # shellcheck disable=SC2086
    hand click $point
    sleep 0.8
}
# A row of Shelf does not tell the accessibility tree that it has the keyboard, so `drive key` would refuse.
close_island() {
    for _ in 1 2 3 4; do
        shows AXButton || return
        hand key 53
        sleep 0.6
    done
}
# The event of the shortcut leaves Option pressed for the next events, and a drag with Option copies.
shortcut() {
    drive key shortcut
    hand key 58
    sleep 0.8
}
home() {
    close_island
    for _ in 1 2 3; do
        shortcut
        shows Settings && return
    done
    echo "error: Home did not open" >&2
    return 1
}
screen() { home && press "$me" "$1*"; }
texts() { hand tree "$me"; }
# Not a pipe: grep -q stops early, and pipefail would turn a match into a failure.
shows() { grep -qF -- "$1" <<<"$(texts)"; }
runs() { pgrep -x SwarmIsland >/dev/null; }
front() { hand front; }
# The keys reach the editor. Only the real text field proves it.
types() { drive type "$1" >/dev/null; }
is_private() {
    defaults export "$me" - | plutil -extract 'settings\.v1' raw - 2>/dev/null | base64 -d | grep -q '"privateMode":true'
}
private_mode() { # on or off
    close_island
    for _ in 1 2 3; do
        if is_private; then [ "$1" = on ] && return; else [ "$1" = off ] && return; fi
        # shellcheck disable=SC2046
        hand menu $(hand at "$me" SwarmIsland)
        sleep 1
        press "$me" "Private mode" || hand key 53
    done
    echo "error: Private mode is not $1" >&2
}
share() { # row
    press "$me" "$1"
    press "$me" "Share…"
    for _ in 1 2 3 4 5 6 7 8 9 10; do
        shows AirDrop && return
        sleep 1
    done
}
# The first text below the island belongs to the picker.
picker_title() { texts | awk '/ Remove \| /{ below = 1 } below && /^AXStaticText/' | head -1 | sed 's/.*| //'; }
picker_says() { [[ "$(picker_title)" == "$1"* ]]; }
# The closed island is not on this screen, because it has no camera housing. So the shortcut opens it
# during the drag. Finder is in front, because a drag from it brings it there.
drag_to_island() { # file name
    local point
    close_island
    osascript -e 'tell application "Finder" to activate' >/dev/null
    sleep 0.5
    point=$(hand at com.apple.finder "$1") || return 1
    # shellcheck disable=SC2086
    hand down $point
    hand move 700 600
    shortcut
    hand move 750 90
    sleep 0.5
    # The second press closes Home. The drop target stays, without the keyboard, as at the notch.
    shortcut
}
# The letter d selects delta.txt, but only if Finder gets the key.
finder_hears() {
    osascript -e 'tell application "Finder" to select file "beta.txt" of folder "Trial" of home' >/dev/null
    hand key 2
    sleep 1
    heard=$(osascript -e 'tell application "Finder" to get name of item 1 of (get selection)')
    [ "$heard" = delta.txt ]
}
is_finder() { [ "$1" = com.apple.finder ]; }
start_app() {
    open dist/SwarmIsland.app
    sleep 2
}

finish() {
    {
        echo "| Key | Result | Seen |"
        echo "| --- | --- | --- |"
        sed -E 's/^CHECK ([^ ]+) (Pass|Fail) (.*)$/\1\t\2\t\3/' "$results" | tr '|' '/' | awk -F '\t' '{ print "| `" $1 "` | " $2 " | " $3 " |" }'
    } >>"${GITHUB_STEP_SUMMARY:-/dev/null}"
    failed=$(grep -cE '^CHECK [^ ]+ Fail' "$results")
    echo "$(wc -l <"$results" | tr -d ' ') checks, $failed failed"
    [ -s "$results" ] && [ "$failed" -eq 0 ]
}

# MARK: Prepare

for name in alpha beta gamma delta; do echo "$name" >"$files/$name.txt"; done
before=$(cat "$files"/*.txt | shasum)
for key in NSAutomaticCapitalizationEnabled NSAutomaticSpellingCorrectionEnabled NSAutomaticTextCompletionEnabled; do
    defaults write -g "$key" -bool false
done
osascript >/dev/null <<SCRIPT
tell application "Finder"
    set shown to make new Finder window to (POSIX file "$files" as alias)
    set toolbar visible of shown to false
    set current view of shown to list view
    set bounds of shown to {520, 520, 1000, 690}
end tell
SCRIPT
start_app
touch "$work/note.txt"
open -a TextEdit "$work/note.txt"
sleep 3
image ready

# MARK: Only the calendar question, several times

# Answers the real question and follows the front app and the island for about two seconds.
answer() { # round, key, button
    local point start open=yes seen=""
    pkill -TERM -x SwarmIsland
    sleep 1
    tccutil reset Calendar "$me" >/dev/null
    start_app
    open -a TextEdit
    sleep 1
    home
    press "$me" "Show meetings"
    sleep 1.5
    point=$(hand at any "$3") || { check "$2-question" false "round $1: no question"; return; }
    # shellcheck disable=SC2086
    hand click $point
    start=$(perl -MTime::HiRes=time -e 'printf "%.3f", time')
    for _ in 1 2 3 4 5 6 7 8; do
        shows Settings || open=no
        seen+=" $(perl -MTime::HiRes=time -e 'printf "%.2f", time - shift' "$start")s:$(front):$open"
        sleep 0.1
    done
    check "$2-stays-open" "[ $open = yes ]" "round $1:$seen"
    [ "$open" = yes ] || return
    # Without a click first. The events go to whatever has the keyboard.
    hand key 53
    sleep 0.8
    check "$2-escape" 'runs && ! shows Settings' "round $1: does Escape close Home"
}
if [ -n "$rounds" ]; then
    for ((round = 1; round <= rounds; round++)); do
        answer "$round" calendar-refuse "Don’t Allow"
        answer "$round" calendar-allow "Allow Full Access"
    done
    finish
    exit
fi

# MARK: Keyboard and files

drive type "begin " >/dev/null
home
image home
close_island
check keys-return 'types end' "after the shortcut and Escape, front app $(front)"

drag_to_island alpha.txt
image drag-over
hand up 750 90
sleep 0.8
image dropped
seen=$(front)
check drop-front-app 'is_finder "$seen"' "front app after the drop: $seen"
close_island
check drop-keys finder_hears "Finder after a drop and Escape"
home
check drop-from-finder 'shows "Shelf, 1 file"' "$(texts | grep -o 'Shelf,.*')"

# On the Mac of the owner a resting file once made the app active. This Mac never does that, also not without
# the fix in FrontApp.swift. So these checks and the ones of the Shelf drag are no evidence for that fix.
drag_to_island beta.txt
sleep 3
image drag-hold
seen=$(front)
check hold-3s-target 'shows "Keep in Shelf"' "the drop target after 3 s: $(texts | grep -m1 -o 'Keep.*')"
hand move 700 660
hand up 700 660
sleep 0.8
close_island
check hold-3s-front-app 'is_finder "$seen"' "front app after a file rested for 3 s: $seen"
check hold-3s-keys finder_hears "Finder after 3 s without a drop"
home
check hold-adds-nothing 'shows "Shelf, 1 file"' "$(texts | grep -o 'Shelf,.*')"

close_island
osascript -e 'tell application "Finder" to select {file "gamma.txt" of folder "Trial" of home, file "delta.txt" of folder "Trial" of home}' >/dev/null
drag_to_island gamma.txt
hand up 750 90
sleep 0.8
screen Shelf
image shelf
check drop-two 'shows gamma.txt && shows delta.txt && shows alpha.txt' "$(texts | grep -c '\.txt,') rows on Shelf"

# MARK: Use the files

point=$(hand at "$me" "alpha.txt,*")
read -r _ row <<<"$point"
icon=$(texts | grep -F 'alpha.txt,' | head -1 | sed 's/.*\[\([0-9]*\) .*/\1/')
hand down $((icon + 45)) "$row"
sleep 0.4
hand move 750 90
sleep 2
seen=$(front)
image shelf-drag
hand up 750 90
sleep 0.5
check shelf-drag-front-app 'is_finder "$seen"' "front app while a Shelf file rested: $seen"
close_island
check shelf-drag-keys finder_hears "Finder after the drag of a Shelf file"

screen Shelf
press "$me" "alpha.txt,*"
press "$me" "gamma.txt,*"
press "$me" "Copy"
image copied
close_island
osascript -e 'tell application "Finder"' -e 'activate' -e "open (POSIX file \"$pasted\" as alias)" -e 'end tell' >/dev/null
sleep 1
hand key 9 command
sleep 2
check paste-in-finder 'cmp "$files/alpha.txt" "$pasted/alpha.txt" && cmp "$files/gamma.txt" "$pasted/gamma.txt"' "pasted: $(ls "$pasted" | tr '\n' ' ')"
check originals-unchanged '[ "$(cat "$files"/*.txt | shasum)" = "$before" ]' "$(ls "$files" | wc -l | tr -d ' ') originals"
osascript -e 'tell application "Finder" to close front window' >/dev/null
open -a TextEdit
sleep 1

private_mode on
screen Shelf
image shelf-private
check private-shelf 'shows "TXT file" && ! shows .txt' "$(texts | grep -c ' file,') general names"
share "TXT file*"
image share-private
check private-share 'picker_says "TXT file" && ! shows .txt' "title of the picker with Private mode: $(picker_title)"
hand key 53
sleep 0.5
private_mode off
screen Shelf
press "$me" "gamma.txt,*" # Off, so that one file stays selected and the picker shows its name.
share "delta.txt,*"
image share-public
check public-share 'picker_says delta' "title of the picker without Private mode: $(picker_title)"
hand key 53

# MARK: Update check

# The answer depends on the releases on GitHub, so each of the three texts passes.
update_says() { texts | grep -oE 'You have the latest version|Version [0-9.]+ is available|Could not check for updates' | head -1; }
check_for_updates() {
    close_island
    # shellcheck disable=SC2046
    hand menu $(hand at "$me" SwarmIsland)
    sleep 1
    press "$me" "Check for Updates…"
    for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do
        said=$(update_says)
        [ -n "$said" ] && return
        sleep 1
    done
}
drive type "before " >/dev/null
check_for_updates
image update-alert
check update-alert '[ -n "$said" ]' "the alert says: $said"
check update-keyboard '[ "$(front)" = "$me" ]' "front app while the alert is open: $(front)"
# Escape is Cancel. An alert with OK alone takes Return.
if [[ "$said" == *available ]]; then hand key 53; else hand key 36; fi
sleep 1
check update-closes '[ -z "$(update_says)" ]' "after the key: $(update_says)"
check update-keys-return 'types after' "front app after the alert: $(front)"
check_for_updates
osascript -e 'with timeout of 5 seconds' -e 'tell application id "io.github.sonqh.SwarmIsland" to quit' -e 'end timeout'
sleep 2
check update-quit '[ -n "$said" ] && ! runs' "Quit while the alert is open"
pkill -TERM -x SwarmIsland
start_app
open -a TextEdit
sleep 1

# MARK: Timer

screen Timer
press "$me" "Focus · 25 min"
sleep 3
press "$me" Pause
paused=$(texts | grep -oE '2[0-9]:[0-9]{2}|0:[0-9]{2}' | head -1)
image paused
sleep 3
later=$(texts | grep -oE '2[0-9]:[0-9]{2}|0:[0-9]{2}' | head -1)
check pause-shows-rest '[[ "$paused" == 24:5* && "$paused" == "$later" ]]' "paused at $paused, 3 s later $later"
press "$me" "End timer"
press "$me" "Custom…"
hand key 53
sleep 0.8
image custom-escape
check custom-escape-focus 'drive tree | grep -A12 "\"focused\" : true" | grep -q "min\"\|Custom"' "focus: $(drive tree | grep -A12 '"focused" : true' | grep '"label"' | tr -d '\n')"
press "$me" "Custom…"
hand key 0 command # Select all, then 1.
hand key 18
sleep 0.3
press "$me" "Start 1 min"
started=$SECONDS

# MARK: Calendar

# macOS asks up to three times whether this script may use the Calendar app.
calendar() { osascript -e 'with timeout of 40 seconds' -e 'tell application "Calendar"' "$@" -e 'end tell' -e 'end timeout'; }
calendar -e 'make new calendar with properties {name:"Trial"}' &
maker=$!
for _ in 1 2 3 4 5 6; do
    sleep 2
    press any "Allow Full Access" || press any "Allow"
    kill -0 "$maker" 2>/dev/null || break
done 2>/dev/null
wait "$maker"
echo "calendar made with status $?"
calendar -e 'set begin to (current date) + 20 * minutes' \
    -e 'tell calendar "Trial" to make new event with properties {summary:"Secret plan", location:"Hidden room", start date:begin, end date:begin + 30 * minutes, url:"https://zoom.us/j/0"}'
image calendar-app
open -a TextEdit
home
press "$me" "Show meetings"
sleep 2
image calendar-question
answered=yes
press any "Don’t Allow" || answered=no
sleep 1
image calendar-refused
check calendar-refuse-stays-open '[ "$answered" = yes ] && shows Settings' "is Home open after Don't Allow"
home
check calendar-refuse 'shows "Calendar access is off" && ! shows "Show meetings"' "Home at the next opening"

left=$((62 - SECONDS + started))
[ "$left" -gt 0 ] && sleep "$left"
screen Timer
image timer-ended
check timer-ends 'shows "Timer finished"' "$(texts | grep -m1 'finished')"

pkill -TERM -x SwarmIsland
sleep 1
tccutil reset Calendar "$me"
start_app
open -a TextEdit
sleep 1
home
press "$me" "Show meetings"
sleep 2
image calendar-question-2
answered=yes
press any "Allow Full Access" || answered=no
sleep 1
image calendar-allowed
check calendar-allow-stays-open '[ "$answered" = yes ] && shows Settings' "is Home open after Allow Full Access"
home
image meeting
check calendar-allow 'shows "Join Secret plan"' "$(texts | grep -m1 Zoom)"
old=$(texts | grep -m1 Zoom | sed "s/.*| //")
calendar -e 'tell calendar "Trial"' -e 'set found to first event whose summary is "Secret plan"' \
    -e 'set end date of found to (current date) + 90 * minutes' -e 'set start date of found to (current date) + 50 * minutes' -e 'end tell'
sleep 3
home
new=$(texts | grep -m1 Zoom | sed "s/.*| //")
check moved-meeting '[ -n "$old" ] && [ -n "$new" ] && [ "$new" != "$old" ]' "$old -> $new"
private_mode on
home
image meeting-private
check private-meeting '! shows Secret && ! shows Hidden && shows "Join Meeting"' "$(texts | grep -m1 Join)"
press "$me" "Join Meeting"
sleep 4
image joined
address=$(hand tree com.apple.Safari | grep -io -m1 'zoom[^ |]*')
check join-opens-link '[ "$(front)" = com.apple.Safari ] && [ -n "$address" ]' "front app $(front), Safari shows $address"

finish
