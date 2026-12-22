# See what comes next and act on it

## Why

A meeting starts in five minutes, a file has to move from Finder to a mail, and a focus session should end at 10:50. Each of these needs a window or a menu today. The island can show the next one and offer the one action that finishes it. These features need no AI tool, so they work for everybody from the first day.

## What Changes

- Home opens on the list Next. It has at most three items and stays the same while Home is open.
- The closed island shows the meeting that starts now, the running timer or nothing.
- Focus Timer: Focus 25 minutes, Break 5 minutes, or a custom time.
- Shelf: hold up to four files at the notch and drag them out later.
- Meetings: the next event of the macOS calendar with a Join button.

## Capabilities

### New Capabilities

- `home` orders the next items and defines the closed island, Peek and short messages.
- `focus-timer` runs one timer.
- `shelf` keeps references to files.
- `meetings` reads the calendar with consent and opens a meeting link.

### Modified Capabilities

- `panel` gets the scenario for personal text in Private mode, because change 003 shows no personal text.
- `resident-runtime` gets the scenario for one deadline, because change 003 has only one timed operation.

## Success

For five workdays the owner joins meetings, times focus sessions and moves files with the island. No timer ends late by more than 1 second, no wrong meeting opens and no original file changes. The idle budget of change 003 still holds with all features on.

## Out of scope

- Music comes in change 005 and assistants in change 007.
- Weather, world clocks, notes, reminders and the camera check from the prototype are not part of the first release.
- Messages about the charger and headphones are not part of it either. macOS already shows both.
- "Insert in document" and "Attach to Mail" from the prototype would need Accessibility access. Drag, Copy and Share replace them.
- The app never writes to the calendar and never copies, moves or uploads a file.
