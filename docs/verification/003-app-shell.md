# Verification of the app shell

An agent did the checks through `Benchmarks/drive.swift` and real events. Where a row names the owner, the owner did the check on 2026-12-22. The owner gave one answer for all five: "look good".

The app changed two times during the checks, and these are the only changes of its code:

| Build | Change | Checks on this build |
| --- | --- | --- |
| 7c93e6c | | The five checks of the owner |
| 7f61c29 | The call that activates Settings | `shortcut-open`, `escape-returns-typing`, `click-outside`, `full-screen`, `idle-30-min` |
| 2e318d4 | Concave corners on Peek. The closed island and Home have the same layout as before. | `click-open`, `quit-leaves-nothing`, and the measured part of `close-without-flicker` |

- Commit: 2e318d4
- macOS: 27.0.1 (26A434)
- Date: 2026-12-22
- Mac: Mac16,7 with M4 Pro, 48 GiB, built-in screen with a camera housing and one external screen, power adapter
- Build: Release, ad hoc signature

| Key | Steps | Observation | Result |
| --- | --- | --- | --- |
| `click-open` | Rest the pointer on the notch. Click Peek. Press Escape with the pointer on the notch. | Peek was 380 points wide and Home 540. Settings had the focus. The island closed to 185 by 32 points. | Pass |
| `shortcut-open` | Press ⌥Space in TextEdit. Press it again. | Home opened, and TextEdit stayed the front app. The second press closed the island. | Pass |
| `escape-returns-typing` | Type in TextEdit, press ⌥Space, press Escape, type again. | The second text stood right behind the first one. | Pass |
| `click-outside` | Open the island with a click. Click the TextEdit window. Type. | The island closed, TextEdit was in front and got the text. | Pass |
| `close-without-flicker` | Open and close four times and read the window about 1000 times per second. The owner opens and closes the island five times and looks at it. | In the four measured runs the window never left the screen. It went once from 540 by 173 to 185 by 32 points, after 162 to 190 ms. The owner tried it. The answer for the five checks together was "look good", without further detail. | Pass |
| `lock-unlock` | The owner opens the island, locks the Mac, waits 10 seconds and unlocks it. | The owner tried it. The answer for the five checks together was "look good", without further detail. | Pass |
| `external-display` | The owner unplugs the external screen with the island open and plugs it in again. | The owner tried it. The answer for the five checks together was "look good", without further detail. | Pass |
| `full-screen` | Put TextEdit in full screen. Hover, open with ⌥Space, press Escape and type. | The closed island was not visible in the black strip. Home covered TextEdit, and the text after Escape went to TextEdit. | Pass |
| `voiceover` | The owner turns on VoiceOver, presses ⌥Space and moves through Home and Settings. | The owner tried it. The answer for the five checks together was "look good", without further detail. | Pass |
| `reduce-motion` | The owner turns on Reduce Motion, then opens and closes the island. | The owner tried it. The answer for the five checks together was "look good", without further detail. | Pass |
| `quit-leaves-nothing` | Right click the menu bar entry and select Quit SwarmIsland. List the processes of the app. | The process ended after 448 ms. It had no child process before, and no process of the app was left. | Pass |
| `idle-30-min` | Close the island, wait 60 seconds and sample the process each second for 30 minutes. | The app used 0.013 percent of one core and 18.6 MiB, with a peak of 18.7 MiB. It woke 143 times and had no child process. The pointer opened Peek once for about one second, and the numbers include that. | Pass |

## More that worked

- Settings came to the front with the keyboard after a click and after the menu. ⌘W closed it, and the next text went to TextEdit.
- The same worked after ⌥Space and Return in 25 of 25 trials. A digit did not reach TextEdit, ⌘W closed Settings, and the next digit reached TextEdit.
- With Settings open behind TextEdit, the text after ⌥Space and Escape went to TextEdit.
- After a click on the menu bar entry, an open island was still open. This check and the one before it ran on the build of 7c93e6c.

## How Settings gets the keyboard

macOS decides whether an app may become active. Each call ran 10 times on a trial build after ⌥Space and Return, with TextEdit in front.

| Call | Settings got the keys |
| --- | --- |
| `NSApp.activate()`, in four orders with the window and the panel | 0 of 10 for each order |
| `NSApp.activate()` with a Dock icon | 0 of 10 |
| `NSRunningApplication.current.activate(options:)` | 0 of 10 |
| `NSRunningApplication.current.activate(from:options:)` with the front app | 10 of 10 |
| `NSWorkspace.openApplication` with the own bundle | 10 of 10 |
| A panel that never activates the app | 10 of 10 |

The app uses `activate(from:options:)`. It is public, not deprecated and needs no bundle. Apple guarantees no result for it, so try this row again on each new macOS.

## Open points

- Open at login needs a real signature and a change of the Mac, so the owner decides about it.
- The run did not try a conflict with the shortcut of another app.
