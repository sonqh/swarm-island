# Verification of the app shell

An agent did the checks through `Benchmarks/drive.swift` and real events. Where a row names the owner, the owner did the check on 2026-12-22. The owner gave one answer for all five: "look good". The text after the colon is the expected result that the owner had in the list.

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
| `close-without-flicker` | Open and close four times and read the window about 1000 times per second. The owner opens and closes the island five times and looks at it. | The window never left the screen. It went once from 540 by 173 to 185 by 32 points, after 152 to 163 ms. The owner saw no problem. | Pass |
| `lock-unlock` | The owner opens the island, locks the Mac, waits 10 seconds and unlocks it. | The owner reported that it looks good: the island was closed, without old content. | Pass |
| `external-display` | The owner unplugs the external screen with the island open and plugs it in again. | The owner reported that it looks good: the island closed and stayed at the notch. | Pass |
| `full-screen` | Put TextEdit in full screen. Hover, open with ⌥Space, press Escape and type. | The closed island was not visible in the black strip. Home covered TextEdit, and the text after Escape went to TextEdit. | Pass |
| `voiceover` | The owner turns on VoiceOver, presses ⌥Space and moves through Home and Settings. | The owner reported that it looks good: VoiceOver read a name for each control. | Pass |
| `reduce-motion` | The owner turns on Reduce Motion, then opens and closes the island. | The owner reported that it looks good: the size changed at once. | Pass |
| `quit-leaves-nothing` | Right click the menu bar entry and select Quit SwarmIsland. | Not done on this commit | Pending |
| `idle-30-min` | Close the island, wait 60 seconds and sample the process for 30 minutes. | The run has not ended | Pending |

## More that worked

- Settings came to the front with the keyboard, after a click, after the menu and after ⌥Space and Return. ⌘W closed it, and the next text went to TextEdit.
- With Settings open behind TextEdit, the text after ⌥Space and Escape went to TextEdit.
- After a click on the menu bar entry, an open island was still open.

## Open points

- Open at login needs a real signature and a change of the Mac, so the owner decides about it.
- The run did not try a conflict with the shortcut of another app.
