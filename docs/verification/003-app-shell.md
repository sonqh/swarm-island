# Verification of the app shell

An agent did the rows with `Pass` through `Benchmarks/drive.swift` and real events. The owner does the rows with `Pending`.

- Commit: 7c93e6c
- macOS: 27.0.1 (26A434)
- Date: 2026-12-22
- Mac: Mac16,7 with M4 Pro, 48 GiB, built-in screen with a camera housing and one external screen, power adapter
- Build: Release, ad hoc signature

| Key | Steps | Observation | Result |
| --- | --- | --- | --- |
| `click-open` | Rest the pointer on the notch. Click Peek. Press Escape with the pointer on the notch. | Peek was 360 points wide and Home 540. Settings had the focus. The island closed to 185 by 32 points. | Pass |
| `shortcut-open` | Press ⌥Space in TextEdit. Press it again. | Home opened, and TextEdit stayed the front app. The second press closed the island. | Pass |
| `escape-returns-typing` | Type in TextEdit, press ⌥Space, press Escape, type again. | The second text stood right behind the first one, after 6 characters. | Pass |
| `click-outside` | Open the island with a click. Click the TextEdit window. Type. | The island closed, TextEdit was in front and got the text. | Pass |
| `close-without-flicker` | Open and close four times and read the window about 1000 times per second. Then the owner looks at it. | The window never left the screen. It went once from 540 by 173 to 185 by 32 points, after 152 to 163 ms. Nobody has looked at it yet. | Pending |
| `lock-unlock` | Open the island, lock the Mac, wait 10 seconds, unlock. | Not done | Pending |
| `external-display` | Unplug the external screen and plug it in again, once with the island open. | With both screens connected, the island was on the built-in one. Nobody unplugged a screen yet. | Pending |
| `full-screen` | Put TextEdit in full screen. Hover, open with ⌥Space, press Escape and type. | The closed island was not visible in the black strip. Home covered TextEdit, and the text after Escape went to TextEdit. | Pass |
| `voiceover` | Turn on VoiceOver. Open the island with ⌥Space and move through Home and Settings. | Not done | Pending |
| `reduce-motion` | Turn on Reduce Motion. Open and close the island. | Not done | Pending |
| `quit-leaves-nothing` | Right click the menu bar entry and select Quit SwarmIsland. | Not done on this commit | Pending |
| `idle-30-min` | Close the island, wait 60 seconds and sample the process for 30 minutes. | The run has not ended | Pending |

## More that worked

- Settings came to the front with the keyboard, after a click, after the menu and after ⌥Space and Return. ⌘W closed it, and the next text went to TextEdit.
- With Settings open behind TextEdit, the text after ⌥Space and Escape went to TextEdit.
- After a click on the menu bar entry, an open island was still open.

## Open points

- Open at login needs a real signature and a change of the Mac, so the owner decides about it.
- The run did not try a conflict with the shortcut of another app.
