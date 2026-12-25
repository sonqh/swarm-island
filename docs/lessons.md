# Lessons

This table is the memory of the project for mistakes. An agent reads it before a task and adds to it after a mistake. [Work with agents](agents.md#learn-from-each-mistake) explains the loop.

| Mistake | Seen in | Level | Guard |
| --- | --- | --- | --- |
| A test command passed although its filter matched no test | PR 2 | test | `scripts/test.sh` |
| The plan took the same process and terminal device as proof that the assistant has the keyboard, but Ctrl-Z gives it to the shell | 007/D10 | judgment | Before a design sends the user to another program, check who gets the next key in each state of that program |
| The plan put `Provider`, `ProviderProcess` and `Route` into Agents, but Core and the views need them and cannot import that target. No task connected the music process or the hook server with the app. | 005 and 007 plans | judgment | Before the first task, name the target of each shared value and the task that connects each new part with `AppMain.swift` |
| A Markdown file with a hard finding reached CI | PR 4 | lint | `.claude/hooks/after-edit.sh` runs the linter after each edit |
| A guide contained a command that does not run | PR 5 | judgment | Run each command once before you write it in a document |
| A stacked PR showed a false conflict after its base was merged | PR 5 | judgment | Merge `main` into the stacked branch as soon as its base is merged |
| A log filter lost the compiler error, because the compiler prints colors | PR 7 | test | `scripts/hosted-mac.test.mjs` |
| Tests of a rule table missed the states that a row leaves out | 003/1.2 | judgment | For each row, send its event also in a state that the row excludes |
| A test proved the focus with its own help: `NSApp.isActive` is true while the panel is key, and `NSApp.activate` stood in for a click. So Settings got no keyboard after the shortcut. | 003/2.2, 003/3.2 | lint | `scripts/lint-rules.mjs`, rule `test-focus` |
| A stopped object still answered one of its methods | 003/2.2, 003/3.2, 010/1.2 | lint | `scripts/lint-rules.mjs`, rule `stop-test` |
| The plan expected macOS to refuse a shortcut of another app, but it refuses only when both apps ask exclusively | 003/2.4 | judgment | Try a claim about macOS between two processes before a design depends on it |
| Two serialized suites ran at the same time and took the keyboard from each other | 003/2.5 | lint | `scripts/lint-rules.mjs`, rule `window-suite` |
| A flag in the object hid a callback that stayed registered, so the test of its removal proved nothing | 003/2.4, 003/3.1 | test | `Tests/SwarmIslandSystemTests/ShortcutTests.swift` and `Tests/SwarmIslandSystemTests/SystemEventsTests.swift` see the callback itself |
| The tests called the closures of a view, so a missing row in the view and a missing connection in the app both passed | 003/3.2 | test | `Tests/SwarmIslandAppTests/SettingsTests.swift` starts the whole app and measures the drawn window |
| `swift test` runs no event loop of AppKit, so a normal window never gets the keyboard there | 003/3.2 | judgment | Prove the keyboard of a normal window on a Mac, as in 003/3.3 |
| A test sent an exit event of the pointer, but on a Mac AppKit also sends one when the panel hides under a resting pointer | 003/2.2 | test | `Tests/SwarmIslandAppTests/PanelTests.swift` sends both events while the pointer rests |
| A window was centered before its content had a size, so it hung to the right | 003/3.2 | test | `Tests/SwarmIslandAppTests/SettingsTests.swift` compares the middle of the window with the screen |
| macOS zoomed the panel each time it hid and came back, and no test or image showed the shaking | 003/2.2 | test | `Tests/SwarmIslandAppTests/PanelTests.swift` checks `animationBehavior` |
| The app used a deprecated call after only one supported call had failed. Another supported call worked each time. | 003/3.3 | judgment | Count the result of each supported call on a Mac before you take a deprecated one |
| A record gave the expected result as something that the owner had reported. The owner only said that it looked good. | 003/3.3 | lint | `scripts/check-record.mjs` |
| Two scenarios of a change needed features of the next change. The gate reported them only after the last task closed. | 003/3.3 | judgment | Before the first task, name the test of each scenario, or move the scenario to the change that can test it |
| The menu of the menu bar entry stood too low and moved under the pointer, because the tests replace the real menu | 003/2.5 | judgment | Open each menu once on a Mac and look at it |
| The shortcut tests failed because the built app was still running and held the keys | 003/2.6 | judgment | Quit the app of this checkout before `scripts/test.sh` |
| The new rule `stop-test` also refused `stop()` in a protocol, which change 005 needs | PR 12 | test | `scripts/lint-rules.test.mjs` |
| A test took the first running app as the other app. That was the lock screen, and closing the window really activated it. | PR 10 | test | `Tests/SwarmIslandAppTests/SettingsTests.swift` checks that the lock screen never gets the keyboard back |
| A test found no text on the island, because SwiftUI builds its accessibility elements only for an assistive app | 004/2.2 | test | `Tests/SwarmIslandAppTests/AccessibilityTree.swift` |
| Each commit with only failing tests turned the hosted Mac red, so the owner got an email for each planned failure | 003/3.2, 004/1.1, 004/1.2, 004/2.1, 004/2.2 | test | `scripts/expect-red.sh`, for a commit that starts with `red: ` |
| The drop target waited for the files, and a disk of the network can take forever to answer | 004/3.3 | test | `Tests/SwarmIslandAppTests/DropTargetTests.swift` |
| Copy still ran when the disk answered after the island was closed, and replaced what the user copied in between | 004/3.4 | test | `Tests/SwarmIslandAppTests/ShelfViewTests.swift` |
| A flag during a read limits only a burst that comes while the read runs. Quick reads with 20 ms between the changes ran 50 times | 004/4.3 | test | `Tests/SwarmIslandCoreTests/CalendarReaderTests.swift` spreads the 50 changes over one second |
| A Join button that came later took the keyboard, because `takesFocus` followed the live state. The next Return would open a meeting. The alert of the update check did the same up to 10 seconds after the click | 004/4.4, 010/1.2 | architecture | `Tests/SwarmIslandAppTests/UpdateAlertTests.swift` covers the alert. `Sources/SwarmIslandApp/ScreenFocus.swift` lets only the user move the keyboard after the first control had it |
| The privacy test read only the labels of VoiceOver. A row that drew the real file name below a general label passed | 004/5.1 | test | `Tests/SwarmIslandAppTests/PrivacyTests.swift` also compares the pixels of two drawings with different names |
| A paused timer showed the time that passed. The test looked only for the button Resume, and no one had looked at the number | 004/2.2, found in 004/5.2 | test | `Tests/SwarmIslandAppTests/TimerViewTests.swift` reads the number |
| A file that rests on the island for a second made the app active, so the next keys did not reach the editor. No test without a real drag can find this | 004/3.3, found in 004/5.2 | test | `Tests/SwarmIslandAppTests/FrontAppTests.swift` and `Tests/SwarmIslandAppTests/SettingsTests.swift` send the notification of macOS |
| A privacy test used a cut JSON text, but the error of Node quotes the input only for other broken text. So a leak of the error passed. | 007/1.1 | test | `Benchmarks/probe/probe.test.mjs` |
| The trial on the hosted Mac passed its check of a resting file, but it also passed without the fix that the check was for | PR 17 | judgment | Take the fix out once and see the new check fail. If it cannot fail there, say so beside the check |
| Home closed after the answer to the calendar question, because the question itself was still the front app. The test changed only between two apps of the user | 004/4.3, found after 004/5.2 | test | `Tests/SwarmIslandAppTests/SettingsTests.swift` keeps the question in front at the answer |
| A dry run used the file name of a release, so it could replace a notarized archive | 009/1.2 | test | `scripts/release.test.mjs` |
| The release looked for a clean tree only before tests that take minutes, so a later edit could reach the archive | 009/1.1 | test | `scripts/release.test.mjs` |
| A filter removed the exact identity from the output of `codesign`, but the tool also prints it in other forms | 009/1.1 | test | `scripts/release.test.mjs` |
| A page of a release was accepted by its prefix, but `..` leaves the path behind the prefix | 010/1.1 | test | `Tests/SwarmIslandSystemTests/UpdateCheckTests.swift` |
| A modal alert inside a task of the main actor held each other task, also the timer. The first test read its flag after the alert was closed and passed | 010/1.2 | test | `Tests/SwarmIslandAppTests/UpdateAlertTests.swift` |
| The first timer of the bench stopped before the panel showed anything, and the self test passed with 20 ms instead of 50 ms | 011/1.2 | judgment | Before a frame time counts, look at what that frame shows |
| `run.sh` said that the app had crashed and still ended with 0 | 011/1.2 | test | `scripts/report.test.mjs` |
| The report rounded a value before it compared it, so 50.0005 MiB passed a limit of 50 | 011/1.1 | test | `scripts/report.test.mjs` |
| The epic listed the files of each part, but two parts needed the same line in `spec-ctx.toml` for Node tests. CI found it after the code was ready | 009, 011 | test | `spec-ctx.toml` |

## How to read a row

- `Seen in` lists each task or PR where it happened, with commas. Add to an old row before you write a new one.
- `Level` is `architecture`, `type`, `lint`, `test`, `judgment` or `open`. The first four stop the mistake without a reader. `open` means that nobody has chosen a guard yet.
- `Guard` names the file that stops it, in backticks. For `judgment` it has one short instruction.

`node scripts/lint-rules.mjs` fails when a mistake happened twice and its level is still `judgment` or `open`. It also fails when a guard does not exist. Delete a row when its mistake can no longer happen.
