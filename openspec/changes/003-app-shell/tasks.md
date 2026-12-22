# Tasks

Run the tasks in order on a Mac with Xcode 27. A task creates only the files it names and their tests. Tag each test with `// Covers: <scenario ID>` and each main type with `// Implements: <requirement ID>`.

## 1. Core

- [ ] 1.1 Create the package, the CI job and the time types from D1 and D2. Test the fake scheduler in `Tests/SwarmIslandCoreTests/IdleTests.swift`. A replaced deadline never fires, a past date fires once, and `set(nil)` cancels. Delete the `.gitkeep` files in folders that now have a file. [REQ-RES-001] Verify: `bash scripts/test.sh --filter IdleTests`
- [ ] 1.2 Write the state, the events, the effects and the reducer from D3 and D4 in `Sources/SwarmIslandCore/IslandState.swift` and `Sources/SwarmIslandCore/IslandReducer.swift`. Write one test for each table row, plus 179 ms, 180 ms and a resting pointer. [REQ-UI-001] [REQ-UI-006] [REQ-UI-007] Verify: `bash scripts/test.sh --filter ReducerTests`
- [ ] 1.3 Write the mode, the sizes and the camera rectangle from D6 and the pure function of D7. Test every row of the size table and every screen case that D7 names. [REQ-UI-003] Verify: `bash scripts/test.sh --filter LayoutTests`
- [ ] 1.4 Write the store and the work counter from D5, and the real time types from D2. Open and close 1000 times, then advance the fake clock by 30 minutes. The counters must not change during that time. [REQ-RES-001] Verify: `bash scripts/test.sh --filter StoreTests`

## 2. Island

- [ ] 2.1 Write the tokens, the views and the images from D11, D12 and D13. Test the contrast of each pair. Open each image in `.build/snapshots/` and compare it with the prototype before you finish. [REQ-UI-009] [REQ-UI-001] Verify: `bash scripts/test.sh --filter "SnapshotTests|ThemeTests"`
- [ ] 2.2 Write the panel, the presenter and the keyboard ownership from D8 and D9. Write the part of D7 that reads `NSScreen` in `Displays.swift`, and the entry point in `Sources/SwarmIslandApp/AppMain.swift`. Test the style, the level, `canBecomeKey` in each state and the order of the two frame changes. [REQ-UI-001] [REQ-UI-003] [REQ-UI-006] Verify: `bash scripts/test.sh --filter PanelTests`
- [ ] 2.3 Write the bundle script and the plist from D17. Start the app and open the island by click. [REQ-UI-008] Verify: `bash scripts/app.sh --check`
- [ ] 2.4 Write the shortcut from D10. Test registration, a refusal, a change of the choice and quit with a fake registrar. [REQ-UI-006] Verify: `bash scripts/test.sh --filter ShortcutTests`
- [ ] 2.5 Write the menu bar entry and the panel position without a camera from D15. Test the menu content, the marks of both modes and a position near each screen edge. [REQ-UI-008] [REQ-UI-003] Verify: `bash scripts/test.sh --filter MenuBarTests`
- [ ] 2.6 Write the drive tool and the skill `verify-app` with the feature file `shell.md` from D18. Follow the skill once from Open to Cleanup: open by click and by shortcut, type in TextEdit before and after, and look at each image. The evidence must exist after Cleanup. [REQ-UI-006] [REQ-UI-009] Verify: `swift Benchmarks/drive.swift doctor`

## 3. Daily behavior

- [ ] 3.1 Write the system events from D14. Send each notification to a private center in the test and expect the event. After `stop()` no subscription is left. [REQ-UI-003] [REQ-UI-007] [REQ-RES-001] Verify: `bash scripts/test.sh --filter SystemEventsTests`
- [ ] 3.2 Write the settings, their storage and the window from D16. Test a round trip, damaged data, a missing key and the login item states with a fake service. [REQ-UI-010] [REQ-UI-007] Verify: `bash scripts/test.sh --filter SettingsTests`
- [ ] 3.3 Try the app on the Mac and record one row per key in `docs/verification/003-app-shell.md`, with the exact steps and the result. Drive the keys that the skill `verify-app` can reach. The owner does the others, for example the lock and VoiceOver. A failed row returns to the task that owns it. [REQ-UI-001] [REQ-UI-003] [REQ-UI-006] [REQ-UI-007] [REQ-UI-009] [REQ-RES-001] Verify: `node scripts/check-record.mjs docs/verification/003-app-shell.md click-open shortcut-open escape-returns-typing click-outside close-without-flicker lock-unlock external-display full-screen voiceover reduce-motion quit-leaves-nothing idle-30-min`
