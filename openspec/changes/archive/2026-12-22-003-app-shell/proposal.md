# Put a quiet island at the notch

## Why

Every feature needs the same base: a panel at the notch, a menu bar entry and one way to open and close. The base also does no work between events. The present plan builds these parts inside the assistant work. The owner wants the everyday parts first, so the base gets its own change.

## What Changes

- A Swift package, an app bundle and a Swift test job in CI.
- One store for the state of the island and one deadline for all timed work.
- An island at the notch with three states: closed, Peek and open. A Mac without a notch uses the menu bar.
- One shortcut, a full keyboard path and the return of the keyboard to the previous app.
- Private mode, Quiet mode, lock handling and Settings.

Home is empty in this change. It says "Nothing needs you" and offers Settings.

## Capabilities

### New Capabilities

- `resident-runtime` keeps the app silent between events.
- `panel` defines what the island shows, how it opens and who has the keyboard.

## Success

The owner starts the app, opens the island by click and by ⌥Space, reads it with VoiceOver, locks the Mac and quits. The keyboard is always back in the previous app after Escape. The app stays at or below 0.2 percent of one core and 50 MiB during 30 idle minutes.

## Out of scope

This change has no timer, file, meeting, music or assistant feature. It adds no dependency, account, network request or signed release.
