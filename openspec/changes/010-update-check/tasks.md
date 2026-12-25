# Tasks

Give each lesson in the text of the pull request. The lead adds it to `docs/lessons.md`.

## 1. New version

After: none

- [x] 1.1 Write the request of D1 in `Sources/SwarmIslandSystem/UpdateCheck.swift`. Use a fake URL protocol. Cover 0.9.0 against 0.10.0, a bad tag, a foreign URL, a timeout and an offline Mac in `Tests/SwarmIslandSystemTests/UpdateCheckTests.swift`. [REQ-REL-002] Verify: `bash scripts/test.sh --filter UpdateCheckTests`

- [x] 1.2 Add the menu item, the alert and the count of D2 and D3 in `Sources/SwarmIslandApp/MenuBarItem.swift`, `Sources/SwarmIslandApp/AppMain.swift` and `Sources/SwarmIslandApp/UpdateAlert.swift`. Test them in `Tests/SwarmIslandAppTests/MenuBarTests.swift` and `Tests/SwarmIslandAppTests/UpdateAlertTests.swift`. [REQ-REL-002] [REQ-UI-008] Verify: `bash scripts/test.sh --filter "MenuBarTests|UpdateAlertTests"`
