# SwarmIsland HTML prototype (V5)

Open `index.html` in a browser. It runs from disk, offline, with no build step or server. React and htm are bundled in `vendor/`. All text uses the system font.

This is a design prototype with synthetic data. It grants no implementation authority and is not part of the Swift app.

## Try it

The page opens on Everyday: music, a meeting at 10:30 and no AI assistant. The bar below the simulated Mac belongs to the prototype.

- **Scenarios** opens a drawer with starting points, time jumps, events, display options and developer tools.
- **Assistant moments**, inside Scenarios, plays short scenes. The bar below the Mac says what to watch.
- **Reset** returns to Everyday and clears every option.

| Starting point | Use it to check |
| --- | --- |
| Everyday | Join a meeting, pause music, keep a file, start a timer |
| Busy day | A request, a meeting, a timer and music at the same time |
| With assistants | Find and open a waiting task |
| YouTube in a browser | Pause and skip a web player that has no Previous control |
| Quiet afternoon | The plain notch with no activity |
| Display without a notch | The same panel from the menu bar |

The simulated clock moves with the time buttons and with real events. It does not refresh every minute.

## What changed in V5

V5 answers one question first: what needs you next?

![Before and after views of a message, Home and Peek](media/v5-before-after.jpg)

- A message contains the question. A permission request also contains the full command when it has one.
- Home opens on a list named Next. It has up to three items.
- Peek names the waiting request, then the timer and the next meeting.

Next uses this order:

1. A meeting that starts within two minutes
2. Requests, the oldest first
3. Possible requests
4. Failed tasks
5. The next meeting
6. New results

The next meeting always has a place. The list stays the same while Home is open, so no button moves under the pointer. New work changes the Assistants count. An answered request keeps its row and loses its button.

V5 also changes these details:

- A charger or headphone message no longer covers a timer or a request.
- Music takes one line on Home. It names the browser for a web player, for example YouTube in Edge.
- Private mode hides the title and channel of a web video.
- The assistants use plain drawn tiles.

## Assistant activity

Assistants have a small marker beside the notch. The main area keeps music, meetings and timers. Without an assistant, the marker does not exist.

| Marker | Meaning |
| --- | --- |
| Provider icon | A task is working |
| Amber exclamation mark | A task needs an answer |
| Green check | A finished task you have not read |
| Red triangle | A failed task you have not read |
| Number | Several tasks share that state |

When a task finishes, fails or needs you, the island opens for a few seconds. It contains the question or the result, with the provider. A question also names its project. Private mode hides that text. Click the message to see the result. Click its button to go to the conversation. Rest the pointer on the message to keep it open. Results that arrive together share one message.

The marker stays until the result has been in view. Click it to open Assistants, where new results have their own section.

The marker changes without a message in these cases:

- Quiet mode is on, the Mac is locked or a meeting is joined.
- A file is being dragged, or the pointer is near the island.
- The island, Settings or a system prompt is open.
- A Focus timer is running and the event is a result. A request still opens its message.

Starting a task never opens a message. Work that finishes in the window you are using adds no marker.

## Keyboard

| Key | Effect |
| --- | --- |
| ⌥Space | Open the island. A message on screen opens first. Otherwise, a waiting task opens Assistants with the oldest verified request selected. Press it again to close. Settings offers ⌃⌥Space. |
| Return | Activate the focused control or the selected task, once |
| ↑ and ↓ | Move inside the current list |
| Tab and ⇧Tab | Move through controls. A task row comes before its own buttons. |
| Escape | Cancel a drag, recipient list, custom timer or permission prompt first. Otherwise close the island from any screen, or dismiss a message. |
| Back or ⌘[ | Go up one level |
| ⌥⇧P | Bring back the prototype controls after hiding them |

On the desktop, Space selects a sample file and Return keeps the selection in Shelf. In Shelf, buttons insert, attach, share or remove the selected files.

Escape closes the Settings and setup windows. It never grants a permission, and it leaves timers, music and tasks running. If your browser takes ⌥Space or ⌘[, use the button in Scenarios or the Back button.

## Limits of the simulation

- The camera image, calendar, files, recipients, meetings and assistants are fixtures. Send, Join and Open act only inside the page.
- Shelf holds four references. The page has five sample files.
- An assistant row can open a simulated window. It never answers or approves a request.
- The marker, the message timing, the closed island and the Next order are proposals for review.
- The questions, commands and results are sample text. The [architecture](../docs/architecture.md) does not let provider text reach the app today. The owner agreed on 2026-12-22 to a short excerpt in memory, if it costs little. A decision record must set the limits before native work uses it.
- You can type in the last paragraph of the Pages window. The text disappears on reload.
- Browser results say nothing about native CPU, GPU, memory, battery, macOS focus or VoiceOver.

## Browser tests

The `next` suite covers V5. The other suites describe V4. Four of their cases failed on V4.1 and still fail: `UX-06`, `AI-03-replaced`, `AI-04` and `KB-03`. `UX-06` expects the V4 closed island. `KB-03` uses a Mac text key and fails on Linux. The other two need a check.

The tests need Node.js and an existing Playwright package with its Chromium. Run them from the repository root. Set `PLAYWRIGHT_DIR` to the folder of your `playwright` package.

```sh
export PLAYWRIGHT_DIR=/path/to/node_modules/playwright
node prototype/tests/run.mjs --out /tmp/swarmisland-v4
```

| Option | Effect |
| --- | --- |
| `--suite p1,ux,files,ai,access,perf,next` | Run the named suites. The default is all of them. |
| `--only AI-03,KB` | Run cases whose ID starts with one of these |
| `--facts` | Print counters, contrast and target sizes |
| `--app DIR` | Test another copy of the prototype |
| `--jobs N` | Set the number of parallel pages. The default is 6. |

The run writes screenshots and a JSON result to the `--out` folder and exits with an error if a case fails. A case ID can have several variants, such as `AI-03-closed`. Every page runs offline. Some cases use a controlled clock, and the output names them.

`PF-02` overrides `document.visibilityState` and sends the browser event, because a headless page cannot be hidden. Check a real hidden tab by hand.

## Third-party notices

- React 18.3.1 and ReactDOM 18.3.1, MIT License, Copyright (c) Meta Platforms, Inc. and affiliates.
- htm 3.1.1, Apache License 2.0, Copyright 2018 Google Inc.
