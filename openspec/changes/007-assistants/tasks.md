# Tasks

Start with section 1 on the owner's Mac. The owner approved its scope on 2026-12-22. Section 2 waits for the records of 1.2. Sections 2 to 5, 7 and 8 need no live tool, because they use the fixtures of 1.4. Section 6 comes last. Tag tests and types as in change 003. [Parallel work](../../../docs/parallel.md) explains the sections, `Files` and `Needs: mac`. Task 2.5 is now 7.1. The tasks 2.7, 3.4, 4.2, 4.3, 4.5, 4.6 and 5.2 are now 8.1 to 8.7, in this order. Do not use an old number again. Task 1.2 waits for 1.1 and needs the Mac. A blank line separates two tasks, so that two branches can each close one without a conflict.

## 1. Trial

- [x] 1.1 Write the probe from the section "The probe" of `docs/feasibility.md` in `Benchmarks/probe/`. It records names, sizes and process data and never a value of a prompt, command or answer. Test this with a fixture that contains a secret test value. [REQ-INT-001] Verify: `node --test Benchmarks/probe/probe.test.mjs`
- [ ] 1.2 Run the trial for Claude Code in Terminal and record it in `docs/verification/007-claude.md`. Remove every hook and compare the settings with the copy from before. [REQ-INT-001] [REQ-INT-003] Verify: `node scripts/check-record.mjs docs/verification/007-claude.md permission-event question-event plan-event plain-question answer-event deny-event parallel-tools stop-text failure-event process-chain signature tty tab-focus tab-refused tab-suspended foreground-tool prompt-visible tool-delay-ms cleanup`

- [ ] 1.3 Run the same trial for Codex in Terminal, then only the routes for iTerm2, tmux and both desktop apps. Record a gap as `Not supported` with its reason. Files: `docs/verification/007-codex.md`. Needs: mac. [REQ-INT-001] [REQ-INT-005] Verify: `node scripts/check-record.mjs --allow-gaps docs/verification/007-codex.md permission-event answer-event stop-text failure-event process-chain signature tty tab-focus tab-suspended foreground-tool tool-delay-ms iterm2-tab tmux-pane tmux-two-clients tmux-suspended claude-desktop codex-desktop cleanup`

- [ ] 1.4 Write one fixture per row of D3 and tested version in `Tests/Fixtures/hooks/`, with made up text. Correct D1 and D3 from the records. If a correction changes a requirement, stop and ask the owner. Files: `Tests/Fixtures/hooks/`, `Benchmarks/probe/fixtures.test.mjs`, `openspec/changes/007-assistants/design.md`. [REQ-INT-001] [REQ-INT-002] Verify: `node --test Benchmarks/probe/fixtures.test.mjs`

## 2. Events

- [ ] 2.1 Add the targets `SwarmIslandAgents` and `SwarmIslandHook` and the shared values of D1, D6 and D19 to the package. Write the frame from D2. Test each limit, an unknown key, an unknown version and extra bytes. The helper only exits with code 0 until task 7.1. Files: `Package.swift`, `Sources/SwarmIslandCore/HookFrame.swift`, `Sources/SwarmIslandCore/ProviderProcess.swift`, `Sources/SwarmIslandCore/Session.swift`, `Sources/SwarmIslandAgents/HookFrameCoder.swift`, `Sources/SwarmIslandHook/main.swift`, `Tests/SwarmIslandAgentsTests/HookFrameTests.swift`. [REQ-SES-003] [REQ-RES-002] Verify: `bash scripts/test.sh --filter HookFrameTests`

- [ ] 2.2 Write the mapping from D3. Test each fixture, an unknown key and the consent. Files: `Sources/SwarmIslandAgents/HookMapping.swift`, `Tests/SwarmIslandAgentsTests/HookMappingTests.swift`. [REQ-SES-003] [REQ-INT-002] Verify: `bash scripts/test.sh --filter HookMappingTests`

- [ ] 2.3 Write the process lookup from D1 behind the protocol of D19, and the watch for the end of a process from D7. Test them with a real child process of the test and with made up chains. Include the two process groups of D10. Files: `Sources/SwarmIslandAgents/ProviderProcessReader.swift`, `Sources/SwarmIslandAgents/ProcessExits.swift`, `Tests/SwarmIslandAgentsTests/ProviderProcessTests.swift`. [REQ-SES-004] Verify: `bash scripts/test.sh --filter ProviderProcessTests`

- [ ] 2.4 Write the server from D5 with a fake process lookup. Use a socket in a temporary folder. Test 17 connections, a slow peer, a length of 16385, a full queue, a second start and `stop()`. Count the open descriptors before and after. Files: `Sources/SwarmIslandAgents/HookServer.swift`, `Tests/SwarmIslandAgentsTests/HookServerTests.swift`. [REQ-RES-004] [REQ-RES-002] Verify: `bash scripts/test.sh --filter HookServerTests`

- [ ] 2.6 Write the rules from D6 and D7 in the nested state of D19. Test each table row, a child agent, a repeated stop, a full list and the end of the process. Replay each fixture in a random order with the same seed in each run. No order may crash or leave a request in an ended session. Do not edit IslandState.swift or IslandReducer.swift. Files: `Sources/SwarmIslandCore/Sessions.swift`, `Tests/SwarmIslandAgentsTests/SessionsTests.swift`. [REQ-SES-001] [REQ-SES-002] [REQ-SES-005] Verify: `bash scripts/test.sh --filter SessionsTests`

## 3. Routes

After: 2

- [ ] 3.1 Write the route from D9 and the labels. Files: `Sources/SwarmIslandCore/Route.swift`, `Tests/SwarmIslandCoreTests/RouteTests.swift`. [REQ-INT-005] Verify: `bash scripts/test.sh --filter RouteTests`

- [ ] 3.2 Write the tab from D10 with the script text as a tested pure function. Test a wrong tty, no match, two matches, a process that ended, a suspended process and error −1743 with a fake runner. Files: `Sources/SwarmIslandSystem/TerminalTabs.swift`, `Support/Info.plist`, `Support/SwarmIsland.entitlements`, `Tests/SwarmIslandSystemTests/TerminalTabsTests.swift`. [REQ-INT-003] Verify: `bash scripts/test.sh --filter TerminalTabsTests`

- [ ] 3.3 Write the pane from D11 with a fake runner. Test a suspended assistant and a suspended client. Neither may change the selected pane. If `tmux` is installed, also run it against a private server with its own socket in a temporary folder. Files: `Sources/SwarmIslandSystem/TmuxPanes.swift`, `Tests/SwarmIslandSystemTests/TmuxPanesTests.swift`. [REQ-INT-003] Verify: `bash scripts/test.sh --filter TmuxPanesTests`

## 4. Groups and message

After: 2

- [ ] 4.1 Write the groups and the texts from D12, also for Private mode. Extend `PrivateText` in the new file. Files: `Sources/SwarmIslandCore/SessionGroups.swift`, `Tests/SwarmIslandCoreTests/SessionGroupsTests.swift`. [REQ-UI-004] Verify: `bash scripts/test.sh --filter SessionGroupsTests`

- [ ] 4.4 Write the rules of the message from D14 as a value of D19. Test each scenario of the requirement and the hold with made up dates. Do not edit IslandState.swift or IslandReducer.swift. Files: `Sources/SwarmIslandCore/Message.swift`, `Tests/SwarmIslandCoreTests/MessageTests.swift`. [REQ-UI-011] Verify: `bash scripts/test.sh --filter MessageTests`

## 5. Settings file

After: 2

- [ ] 5.1 Write the settings file editor from D17. Test an empty file, no file, other hooks, comments in the file, a link, a change after the preview, a second setup and removal. After setup and removal, the file is identical byte for byte. The tests use only files in a temporary folder. Files: `Sources/SwarmIslandAgents/HookSettings.swift`, `Tests/SwarmIslandAgentsTests/HookSettingsTests.swift`. [REQ-INT-004] Verify: `bash scripts/test.sh --filter HookSettingsTests`

## 6. Acceptance

After: 8

- [ ] 6.1 Add `--suite assistants` to `Benchmarks/run.sh`. It replays fixtures through the real helper: three sessions, one event per second, five minutes. It compares the shown requests with an independent list. Task 011/1.2 writes to the same script, so the two never run together. Files: `Benchmarks/run.sh`, `Benchmarks/assistants.mjs`. [REQ-RES-005] [REQ-RES-006] Verify: `bash Benchmarks/run.sh --suite assistants --self-test`

- [ ] 6.2 Run the suite on the Mac, try each action and record one row per key. Files: `docs/verification/007-assistants.md`. Needs: mac. [REQ-RES-005] [REQ-RES-006] [REQ-INT-003] [REQ-INT-004] [REQ-UI-011] Verify: `node scripts/check-record.mjs docs/verification/007-assistants.md memory-3-tasks request-p95 tool-delay-ms claude-request claude-open-tab codex-request codex-open-tab suspended-tab ended-session private-mode quiet-mode connect disconnect-clean`

- [ ] 6.3 The owner uses both tools with the app for five workdays and records them. Files: `docs/verification/007-daily-use.md`. Needs: mac. [REQ-INT-001] [REQ-UI-004] Verify: `node scripts/check-record.mjs docs/verification/007-daily-use.md day-1 day-2 day-3 day-4 day-5`

## 7. Helper

After: 2, 005/1

- [ ] 7.1 Write the helper from D4 and put it in `Contents/Helpers/` of the bundle. Run the real binary in the test: no listener, no reply, stalled input, 2 MiB of input and a missing consent file. Its output is empty and its code is 0 each time. Files: `Sources/SwarmIslandHook/main.swift`, `scripts/app.sh`, `Tests/SwarmIslandAgentsTests/HookHelperTests.swift`. [REQ-SES-003] Verify: `bash scripts/test.sh --filter HookHelperTests`

## 8. Screen

After: 3, 4, 5, 7, 005/3

- [ ] 8.1 Connect the server, the lookup and the tasks with the store as D19 says. Test a real frame through a socket in a temporary folder, a disconnect with an open request, and quit. Without a connected provider no server runs. Files: `Sources/SwarmIslandCore/IslandState.swift`, `Sources/SwarmIslandCore/IslandReducer.swift`, `Sources/SwarmIslandApp/AppMain.swift`, `Sources/SwarmIslandApp/PanelPresenter.swift`, `Tests/SwarmIslandAppTests/AgentConnectionTests.swift`. [REQ-INT-002] [REQ-RES-004] Verify: `bash scripts/test.sh --filter AgentConnectionTests`

- [ ] 8.2 Connect the click with the routes as D19 says. Test each route with fakes, a session that ended before the click, and a refused permission. After a failed test of the target, no terminal comes to the front. Files: `Sources/SwarmIslandApp/SessionOpener.swift`, `Sources/SwarmIslandApp/AppMain.swift`, `Sources/SwarmIslandApp/PanelPresenter.swift`, `Sources/SwarmIslandCore/IslandState.swift`, `Sources/SwarmIslandCore/IslandReducer.swift`, `Tests/SwarmIslandAppTests/SessionOpenerTests.swift`. [REQ-INT-003] [REQ-INT-005] Verify: `bash scripts/test.sh --filter SessionOpenerTests`

- [ ] 8.3 Write the list from D16, with the groups of D12. Test the frozen order, the selection, a task that ends while it is selected, and the read mark. Files: `Sources/SwarmIslandCore/SessionList.swift`, `Sources/SwarmIslandApp/AssistantsView.swift`, `Sources/SwarmIslandApp/IslandView.swift`, `Sources/SwarmIslandCore/Layout.swift`, `Sources/SwarmIslandCore/IslandState.swift`, `Sources/SwarmIslandCore/IslandReducer.swift`, `Sources/SwarmIslandApp/Scenes.swift`, `Tests/SwarmIslandAppTests/SnapshotTests.swift`, `Tests/SwarmIslandAppTests/AssistantsViewTests.swift`. [REQ-UI-002] [REQ-UI-004] Verify: `bash scripts/test.sh --filter AssistantsViewTests`

- [ ] 8.4 Write the marker from D13. Add the scenes `marker-one`, `marker-three-groups` and `marker-private` and look at the images. Files: `Sources/SwarmIslandApp/MarkerView.swift`, `Sources/SwarmIslandApp/IslandView.swift`, `Sources/SwarmIslandApp/PanelPresenter.swift`, `Sources/SwarmIslandApp/IslandPanel.swift`, `Sources/SwarmIslandCore/Layout.swift`, `Sources/SwarmIslandApp/Scenes.swift`, `Tests/SwarmIslandAppTests/SnapshotTests.swift`, `Tests/SwarmIslandAppTests/MarkerTests.swift`. [REQ-UI-004] Verify: `bash scripts/test.sh --filter "MarkerTests|SnapshotTests"`

- [ ] 8.5 Connect the message with the store and draw it as in D14. Test that it never takes the keyboard, and that a click beside the button opens the list. Add a scene for a request, a result and Private mode, and look at the images. Files: `Sources/SwarmIslandApp/MessageView.swift`, `Sources/SwarmIslandApp/IslandView.swift`, `Sources/SwarmIslandApp/PanelPresenter.swift`, `Sources/SwarmIslandCore/Layout.swift`, `Sources/SwarmIslandCore/IslandState.swift`, `Sources/SwarmIslandCore/IslandReducer.swift`, `Sources/SwarmIslandApp/Scenes.swift`, `Tests/SwarmIslandAppTests/SnapshotTests.swift`, `Tests/SwarmIslandAppTests/MessageViewTests.swift`. [REQ-UI-011] Verify: `bash scripts/test.sh --filter "MessageViewTests|SnapshotTests"`

- [ ] 8.6 Add the tasks to Next, Peek, Home and the shortcut as in D15. Files: `Sources/SwarmIslandCore/NextList.swift`, `Sources/SwarmIslandCore/Activity.swift`, `Sources/SwarmIslandApp/HomeView.swift`, `Sources/SwarmIslandApp/PeekView.swift`, `Sources/SwarmIslandCore/IslandState.swift`, `Sources/SwarmIslandCore/IslandReducer.swift`, `Sources/SwarmIslandApp/Scenes.swift`, `Tests/SwarmIslandAppTests/SnapshotTests.swift`, `Tests/SwarmIslandCoreTests/NextListTests.swift`, `Tests/SwarmIslandAppTests/PeekTests.swift`. [REQ-UI-002] [REQ-UI-004] Verify: `bash scripts/test.sh --filter "NextListTests|PeekTests"`

- [ ] 8.7 Write the setup screen from D18. Test each state with fake tools. Files: `Sources/SwarmIslandApp/SetupView.swift`, `Sources/SwarmIslandApp/SettingsView.swift`, `Sources/SwarmIslandApp/SettingsWindow.swift`, `Sources/SwarmIslandApp/AppMain.swift`, `Sources/SwarmIslandApp/Scenes.swift`, `Tests/SwarmIslandAppTests/SnapshotTests.swift`, `Tests/SwarmIslandAppTests/SetupViewTests.swift`. [REQ-UI-005] [REQ-INT-004] [REQ-INT-002] Verify: `bash scripts/test.sh --filter SetupViewTests`
