---
name: verify-app
description: Use the real SwarmIsland app on a Mac as a person does, and keep images as evidence. Use it after you change what a person sees or presses. Use it also for a task that needs a real Mac.
argument-hint: "[feature, for example shell]"
---

# Verify the app

Feature: $ARGUMENTS

A test proves logic. This skill proves what a person sees and where the keys go. It needs a Mac with Xcode. `docs/agents.md` says what to do without one.

The tool moves the real pointer and presses real keys. Tell the owner before you start, and stop if the owner uses the Mac at that moment.

## Open

1. Run `pgrep -fl SwarmIsland`. If a copy already runs, ask before you quit it.
2. Run `bash scripts/app.sh --run`.
3. Make the folder for the evidence: `mkdir -p Benchmarks/local/verify`. Git ignores it.

## Doctor

Run `swift Benchmarks/drive.swift doctor`. It must end with exit code 0 and name one window with the name `panel`. If a permission is missing, ask the owner. The owner opens System Settings, Privacy & Security, and turns it on for the terminal. Never look for a way around it.

## Drive

Open the file of the feature in `features/` and do its steps. Wait 0.6 seconds after a step that opens or closes the island.

| Command | Effect |
| --- | --- |
| `hover`, `leave` | Move the pointer to the island, or 200 points below it |
| `click <label>` | Click the one element with this label |
| `key <name>` | Press `escape`, `return`, `tab`, `up`, `down`, `back` or `shortcut` |
| `type <text>` | Type into TextEdit and prove that the text arrived |
| `tree` | Print each element with its label, frame and focus |
| `shot <file>` | Save an image of the panel |

If a command ends with exit code 1, read its message. Do not repeat it blindly. If the owner moved the pointer, do the whole path again.

## Evidence

- Save an image for each state in `Benchmarks/local/verify/`. Open each image and say what you see.
- Compare a changed view with the same state of the prototype.
- Write down the output of `tree` or `type` that proves the state. An image does not prove where the keys go.
- Never upload an image, and never capture the whole screen.

## Cleanup

1. Quit only your copy: `kill -TERM <pid>` with the process ID from `doctor`.
2. Close only the TextEdit document that you opened.
3. Make sure that the files in `Benchmarks/local/verify/` still exist.
4. If the path of a user changed, update the file of the feature in the same task.
