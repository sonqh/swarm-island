# SwarmIsland HTML prototype (V4)

Open `index.html` in a browser. It runs from disk, offline, with no build step or server. React and htm are bundled in `vendor/`. All text uses the system font.

This is a design prototype with synthetic data. It grants no implementation authority and is not part of the Swift app.

## Try it

The page opens on Everyday: music, a meeting at 10:30 and no AI assistant. The bar below the simulated Mac belongs to the prototype.

- **Scenarios** opens a drawer with starting points, time jumps, events, display options and developer tools.
- **Reset** returns to Everyday and clears every option.

| Starting point | Use it to check |
| --- | --- |
| Everyday | Pause music, join a meeting, keep a file, start a timer |
| Busy day | Music, a timer, a meeting and an assistant request at the same time |
| With assistants | Find and open a waiting task |
| Quiet afternoon | The plain notch with no activity |
| Display without a notch | The same panel from the menu bar |

The simulated clock moves with the time buttons and with real events. It does not refresh every minute.

## Keyboard

| Key | Effect |
| --- | --- |
| ⌥Space | Open the island. With a waiting task, Assistants opens with the oldest verified request selected. Press it again to close. Settings offers ⌃⌥Space. |
| Return | Activate the focused control or the selected task, once |
| ↑ and ↓ | Move inside the current list |
| Tab and ⇧Tab | Move through controls. A task row comes before its own buttons. |
| Escape | Cancel a drag, recipient list, custom timer or permission prompt first. Otherwise close the island from any screen. |
| Back or ⌘[ | Go up one level |
| ⌥⇧P | Bring back the prototype controls after hiding them |

On the desktop, Space selects a sample file and Return keeps the selection in Shelf. In Shelf, buttons insert, attach, share or remove the selected files.

Escape closes the Settings and setup windows. It never grants a permission, and it leaves timers, music and tasks running. If your browser takes ⌥Space or ⌘[, use the button in Scenarios or the Back button.

## Limits of the simulation

- The camera image, calendar, files, recipients, meetings and assistants are fixtures. Send, Join and Open act only inside the page.
- Shelf holds four references. The page has five sample files.
- An assistant row can open a simulated window. It never answers or approves a request.
- The order of activities on the closed island is a proposal for review.
- Browser results say nothing about native CPU, GPU, memory, battery, macOS focus or VoiceOver.

## Browser tests

The tests need Node.js and an existing Playwright package with its Chromium. Run them from the repository root. Set `PLAYWRIGHT_DIR` to the folder of your `playwright` package.

```sh
export PLAYWRIGHT_DIR=/path/to/node_modules/playwright
node prototype/tests/run.mjs --out /tmp/swarmisland-v4
```

| Option | Effect |
| --- | --- |
| `--suite p1,ux,files,ai,access,perf` | Run the named suites. The default is all of them. |
| `--only AI-03,KB` | Run cases whose ID starts with one of these |
| `--facts` | Print counters, contrast and target sizes |
| `--app DIR` | Test another copy of the prototype |
| `--jobs N` | Set the number of parallel pages. The default is 6. |

The run writes screenshots and a JSON result to the `--out` folder and exits with an error if a case fails. A case ID can have several variants, such as `AI-03-closed`. Every page runs offline. Some cases use a controlled clock, and the output names them.

`PF-02` overrides `document.visibilityState` and sends the browser event, because a headless page cannot be hidden. Check a real hidden tab by hand.

## Third-party notices

- React 18.3.1 and ReactDOM 18.3.1, MIT License, Copyright (c) Meta Platforms, Inc. and affiliates.
- htm 3.1.1, Apache License 2.0, Copyright 2018 Google Inc.
