# Shell

The closed island covers the camera housing. It opens to Peek or to Home. Home has one tile, Settings.

## How a user reaches it

| Path | Result |
| --- | --- |
| Rest the pointer on the notch | Peek after 180 ms |
| Click the notch or Peek | Home, with the focus on Settings |
| Press ⌥Space | Home, or close it again |
| Click the entry in the menu bar | Home |
| Right click the entry in the menu bar | A menu with Settings, Check for Updates, Private mode, Quiet mode and Quit |
| Press Escape, or click another window | Closed |

## Steps and proof

In this table, `drive` stands for `swift Benchmarks/drive.swift`.

| Step | Proof |
| --- | --- |
| `drive leave`, then `drive shot Benchmarks/local/verify/closed.png` | `doctor` shows the panel with the size of the camera housing |
| `drive hover`, then `drive shot Benchmarks/local/verify/peek.png` | The panel is 380 points wide |
| `drive click "SwarmIsland, Click to open Home"`, then `drive shot Benchmarks/local/verify/home.png` | The panel is 540 points wide. In `tree`, the button Settings has the focus. |
| `drive key escape`, with the pointer still on the notch | The panel is closed and stays closed after one second |
| Open an empty text file in TextEdit. `drive type "begin "`, `drive key shortcut`, `drive key escape`, `drive type "end"` | The second `type` reports 6 characters before its text. So both texts are in one field. |
| `drive key escape` again | Exit code 1, because the island gave the keyboard back |
| `drive hover`, `drive click "SwarmIsland, Click to open Home"`, `drive click Settings` | `doctor` shows the window SwarmIsland Settings, in the middle of the screen with the island |
| `drive key shortcut`, `drive key return` | Settings is in front. In `tree`, its window has the focus. |

## Traps

- An input method such as Telex changes some letters. The words `begin` and `end` stay as they are.
- `click SwarmIsland` finds two elements, the closed island and the menu bar entry. Hover first and click Peek.
- `scripts/test.sh` fails while the app runs, because the app holds ⌥Space.
- On the first `shot`, macOS can ask about screen recording. The owner answers that dialog.
- The image of the panel has no wallpaper. Clear pixels at the top corners look white in some viewers.
- For an item of the right click menu, `tree` gives a place that is some points too high. Take the place from an image.
