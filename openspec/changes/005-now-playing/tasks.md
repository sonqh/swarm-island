# Tasks

Start after change 004 is archived. Task 1.1 needs the owner's Mac with Edge and Chrome, and it can run earlier. Stop after it if D1 says so.

## 1. Source

- [ ] 1.1 Run the trial from D1 and record one row per key in `docs/verification/005-now-playing-trial.md`. Then set the status of `decisions/ADR-006-now-playing-source.md` only if the owner decides it. [REQ-MEDIA-001] [REQ-MEDIA-002] Verify: `node scripts/check-record.mjs docs/verification/005-now-playing-trial.md edge-title edge-pause-10 chrome-title chrome-pause-10 music-pause-10 player-quit parent-killed`
- [ ] 1.2 Add the source and the build script from D2 and put the result in the app bundle. [REQ-MEDIA-003] Verify: `bash scripts/app.sh --check`

## 2. Logic

- [ ] 2.1 Write the parser and the mapping from D4 and D5 in `Sources/SwarmIslandCore/NowPlaying.swift`. Test a full line, a merge, a removed key, an empty payload, broken JSON, a missing title and an unknown command. Use made up titles in the fixtures. [REQ-MEDIA-001] [REQ-MEDIA-002] Verify: `bash scripts/test.sh --filter NowPlayingTests`
- [ ] 2.2 Write the process from D3. Use shell scripts as fake adapters: one prints and waits, one exits at once, one prints a long line, one ignores SIGTERM. No child process may stay. [REQ-MEDIA-003] Verify: `bash scripts/test.sh --filter MediaAdapterTests`
- [ ] 2.3 Write the reducer from D6 and D7. Test each scenario of both requirements with the fake clock. [REQ-MEDIA-002] [REQ-MEDIA-004] [REQ-MEDIA-003] Verify: `bash scripts/test.sh --filter MediaReducerTests`

## 3. Screen

- [ ] 3.1 Write the music line, the closed symbol and the settings from D8 and D9. Add the scenes `music-edge`, `music-private` and `music-no-response` and look at the images. [REQ-MEDIA-001] [REQ-MEDIA-002] [REQ-MEDIA-004] Verify: `bash scripts/test.sh --filter "MusicViewTests|SnapshotTests"`
- [ ] 3.2 Try the feature on the Mac and record one row per key in `docs/verification/005-now-playing.md`. [REQ-MEDIA-001] [REQ-MEDIA-002] [REQ-MEDIA-003] [REQ-RES-001] Verify: `node scripts/check-record.mjs docs/verification/005-now-playing.md edge-10 chrome-10 title-change private-mode feature-off lock app-killed idle-30-min-paused`
