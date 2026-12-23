# Tasks

Task 1.1 comes first and needs the owner's Mac with Edge and Chrome. Stop after it if D1 says so. No other task starts before its record exists. "Change 004" below means that its PR is in `main`. [Parallel work](../../../docs/parallel.md) explains `Files`, `After` and `Needs` and gives the order between changes. A blank line separates two tasks, so that two branches can each close one without a conflict.

## 1. Source

- [ ] 1.1 Run the trial from D1 and record one row per key in `docs/verification/005-now-playing-trial.md`. Then set the status of `decisions/ADR-006-now-playing-source.md` only if the owner decides it. Files: the two named here. After: nothing. Needs: mac. [REQ-MEDIA-001] [REQ-MEDIA-002] Verify: `node scripts/check-record.mjs docs/verification/005-now-playing-trial.md edge-title edge-pause-10 chrome-title chrome-pause-10 music-pause-10 player-quit parent-killed`

- [ ] 1.2 Add the source and the build script from D2 and put the result in the app bundle. Files: `Vendor/mediaremote-adapter/`, `scripts/build-adapter.sh`, `scripts/app.sh`. After: 005/1.1, change 004. Needs: nothing. [REQ-MEDIA-003] Verify: `bash scripts/app.sh --check`

## 2. Logic

- [ ] 2.1 Write the values, the parser and the mapping from D4, and `isBrowser` from D5. Test a full line, a merge, a removed key, an empty payload, broken JSON, a missing title and an unknown command. Use made up titles in the fixtures. Files: `Sources/SwarmIslandCore/NowPlaying.swift`, `Tests/SwarmIslandCoreTests/NowPlayingTests.swift`. After: 005/1.1. Needs: nothing. [REQ-MEDIA-001] [REQ-MEDIA-002] Verify: `bash scripts/test.sh --filter NowPlayingTests`

- [ ] 2.2 Write the process from D3 and the first line rule of D10. Use shell scripts as fake adapters: one prints and waits, one exits at once, one prints a long line, one ignores SIGTERM. No child process may stay. Files: `Sources/SwarmIslandSystem/MediaAdapter.swift`, `Tests/SwarmIslandSystemTests/MediaAdapterTests.swift`. After: 005/2.1. Needs: nothing. [REQ-MEDIA-003] Verify: `bash scripts/test.sh --filter MediaAdapterTests`

- [ ] 2.3 Write the rules of D6 and D7 in the nested state of D10. Test each scenario of both requirements with made up dates. Do not edit `IslandState.swift` or `IslandReducer.swift`. Files: `Sources/SwarmIslandCore/Media.swift`, `Tests/SwarmIslandCoreTests/MediaReducerTests.swift`. After: 005/2.1. Needs: nothing. [REQ-MEDIA-002] [REQ-MEDIA-004] Verify: `bash scripts/test.sh --filter MediaReducerTests`

- [ ] 2.4 Connect the process, the state and the app as D10 says, with the name of the app from D5. Test with a fake `MediaSource`: switch off, lock, unlock, quit, one deadline and no second process. Files: `Sources/SwarmIslandCore/IslandState.swift`, `Sources/SwarmIslandCore/IslandReducer.swift`, `Sources/SwarmIslandApp/AppMain.swift`, `Sources/SwarmIslandApp/PanelPresenter.swift`, `Tests/SwarmIslandAppTests/MediaConnectionTests.swift`. After: 005/1.2, 005/2.2, 005/2.3, change 004. Needs: screen. [REQ-MEDIA-003] [REQ-MEDIA-004] Verify: `bash scripts/test.sh --filter MediaConnectionTests`

## 3. Screen

- [ ] 3.1 Write the music line and the closed symbol from D8. Add the scenes `music-edge`, `music-private` and `music-no-response` and look at the images. Files: `Sources/SwarmIslandApp/MusicView.swift`, `Sources/SwarmIslandApp/HomeView.swift`, `Sources/SwarmIslandApp/PeekView.swift`, `Sources/SwarmIslandApp/ActivityLook.swift`, `Sources/SwarmIslandApp/PanelPresenter.swift`, `Sources/SwarmIslandApp/Scenes.swift`, `Sources/SwarmIslandCore/Activity.swift`, `Sources/SwarmIslandCore/IslandState.swift`, `Sources/SwarmIslandCore/IslandReducer.swift`, `Sources/SwarmIslandCore/Layout.swift`, `Sources/SwarmIslandCore/PrivateText.swift`, `Tests/SwarmIslandAppTests/MusicViewTests.swift`, `Tests/SwarmIslandAppTests/SnapshotTests.swift`. After: 005/2.4. Needs: screen. [REQ-MEDIA-001] [REQ-MEDIA-002] Verify: `bash scripts/test.sh --filter "MusicViewTests|SnapshotTests"`

- [ ] 3.2 Write the settings and the menu entry Licenses from D9. Test the switch, the choice Music, the text after the third failure and Try again. Files: `Sources/SwarmIslandApp/SettingsView.swift`, `Sources/SwarmIslandApp/SettingsWindow.swift`, `Sources/SwarmIslandApp/MenuBarItem.swift`, `Sources/SwarmIslandApp/AppMain.swift`, `Sources/SwarmIslandApp/Scenes.swift`, `Tests/SwarmIslandAppTests/MusicSettingsTests.swift`, `Tests/SwarmIslandAppTests/SnapshotTests.swift`. After: 005/3.1. Needs: screen. [REQ-MEDIA-004] Verify: `bash scripts/test.sh --filter "MusicSettingsTests|SnapshotTests"`

- [ ] 3.3 Try the feature on the Mac and record one row per key. Files: `docs/verification/005-now-playing.md`. After: 005/3.2. Needs: mac. [REQ-MEDIA-001] [REQ-MEDIA-002] [REQ-MEDIA-003] [REQ-RES-001] Verify: `node scripts/check-record.mjs docs/verification/005-now-playing.md edge-10 chrome-10 title-change private-mode feature-off lock app-killed idle-30-min-paused`
