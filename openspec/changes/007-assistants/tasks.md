# Tasks

Start with section 1 on the owner's Mac. The owner approved its scope on 2026-12-22. Section 2 waits for the records of 1.2. Sections 2 to 5 need no live tool, because they use the fixtures of 1.4. Tag tests and types as in change 003.

## 1. Trial

- [ ] 1.1 Write the probe from the section "The probe" of `docs/feasibility.md` in `Benchmarks/probe/`. It records names, sizes and process data and never a value of a prompt, command or answer. Test this with a fixture that contains a secret test value. [REQ-INT-001] Verify: `node --test Benchmarks/probe/probe.test.mjs`
- [ ] 1.2 Run the trial for Claude Code in Terminal and record it in `docs/verification/007-claude.md`. Remove every hook and compare the settings with the copy from before. [REQ-INT-001] [REQ-INT-003] Verify: `node scripts/check-record.mjs docs/verification/007-claude.md permission-event question-event plan-event plain-question answer-event deny-event parallel-tools stop-text failure-event process-chain signature tty tab-focus tab-refused tab-suspended foreground-tool prompt-visible tool-delay-ms cleanup`
- [ ] 1.3 Run the same trial for Codex in Terminal, then only the routes for iTerm2, tmux and both desktop apps. Record a gap as `Not supported` with its reason. [REQ-INT-001] [REQ-INT-005] Verify: `node scripts/check-record.mjs --allow-gaps docs/verification/007-codex.md permission-event answer-event stop-text failure-event process-chain signature tty tab-focus tab-suspended foreground-tool tool-delay-ms iterm2-tab tmux-pane tmux-two-clients tmux-suspended claude-desktop codex-desktop cleanup`
- [ ] 1.4 Write one fixture per row of D3 and tested version in `Tests/Fixtures/hooks/`, with made up text. Correct D1 and D3 from the records. If a correction changes a requirement, stop and ask the owner. [REQ-INT-001] [REQ-INT-002] Verify: `node --test Benchmarks/probe/fixtures.test.mjs`

## 2. Events

- [ ] 2.1 Add the targets `SwarmIslandAgents` and `SwarmIslandHook` to the package. Write the frame and the mapping from D2 and D3. Test each fixture, each limit, an unknown key and the consent. [REQ-SES-003] [REQ-INT-002] Verify: `bash scripts/test.sh --filter "HookFrameTests|HookMappingTests"`
- [ ] 2.2 Write the process lookup from D1 behind a protocol. Test it with a real child process of the test and with made up chains. Include the two process groups. [REQ-SES-004] Verify: `bash scripts/test.sh --filter ProviderProcessTests`
- [ ] 2.3 Write the server from D5. Use a socket in a temporary folder. Test 17 connections, a slow peer, a length of 16385, a full queue, a second start and `stop()`. Count the open descriptors before and after. [REQ-RES-004] [REQ-RES-002] Verify: `bash scripts/test.sh --filter HookServerTests`
- [ ] 2.4 Write the helper from D4 and put it in `Contents/Helpers/` of the bundle. Run the real binary in the test: no listener, no reply, stalled input, 2 MiB of input and a missing consent file. Its output is empty and its code is 0 each time. [REQ-SES-003] Verify: `bash scripts/test.sh --filter HookHelperTests`
- [ ] 2.5 Write the tasks and the rules from D6 and D7. Test each table row, a child agent, a repeated stop, a full list and the end of the process. Replay each fixture in a random order with the same seed in each run. No order may crash or leave a request in an ended session. [REQ-SES-001] [REQ-SES-002] [REQ-SES-004] [REQ-SES-005] [REQ-RES-002] Verify: `bash scripts/test.sh --filter SessionsTests`

## 3. Routes

- [ ] 3.1 Write the route from D9 and the labels. [REQ-INT-005] [REQ-INT-003] Verify: `bash scripts/test.sh --filter RouteTests`
- [ ] 3.2 Write the tab from D10 with the script text as a tested pure function. Test a wrong tty, no match, two matches, a process that ended, a suspended process and error −1743 with a fake runner. [REQ-INT-003] [REQ-INT-005] Verify: `bash scripts/test.sh --filter TerminalTabsTests`
- [ ] 3.3 Write the pane from D11 with a fake runner. Test a suspended assistant and a suspended client. Neither may change the selected pane. If `tmux` is installed, also run it against a private server with its own socket in a temporary folder. [REQ-INT-003] Verify: `bash scripts/test.sh --filter TmuxPanesTests`

## 4. Screen

- [ ] 4.1 Write the groups, the texts and the marker from D12 and D13. Add the scenes `marker-one`, `marker-three-groups` and `marker-private` and look at the images. [REQ-UI-004] Verify: `bash scripts/test.sh --filter "SessionGroupsTests|MarkerTests"`
- [ ] 4.2 Write the message from D14. Test each scenario of the requirement and the hold with the fake clock. [REQ-UI-011] Verify: `bash scripts/test.sh --filter MessageTests`
- [ ] 4.3 Add the tasks to Next, Peek, Home and the shortcut as in D15. [REQ-UI-002] [REQ-UI-004] Verify: `bash scripts/test.sh --filter "NextListTests|PeekTests"`
- [ ] 4.4 Write the list from D16. Test the frozen order, the selection, a task that ends while it is selected, and the read mark. [REQ-UI-002] [REQ-UI-004] Verify: `bash scripts/test.sh --filter AssistantsViewTests`

## 5. Setup

- [ ] 5.1 Write the settings file editor from D17. Test an empty file, no file, other hooks, comments in the file, a link, a change after the preview, a second setup and removal. After setup and removal, the file is identical byte for byte. [REQ-INT-004] Verify: `bash scripts/test.sh --filter HookSettingsTests`
- [ ] 5.2 Write the setup screen from D18. Test each state with fake tools. [REQ-UI-005] [REQ-INT-004] [REQ-INT-002] Verify: `bash scripts/test.sh --filter SetupViewTests`

## 6. Acceptance

- [ ] 6.1 Add `--suite assistants` to `Benchmarks/run.sh`. It replays fixtures through the real helper: three sessions, one event per second, five minutes. It compares the shown requests with an independent list. [REQ-RES-005] [REQ-RES-006] Verify: `bash Benchmarks/run.sh --suite assistants --self-test`
- [ ] 6.2 Run the suite on the Mac, try each action and record one row per key. [REQ-RES-005] [REQ-RES-006] [REQ-INT-003] [REQ-INT-004] [REQ-UI-011] Verify: `node scripts/check-record.mjs docs/verification/007-assistants.md memory-3-tasks request-p95 tool-delay-ms claude-request claude-open-tab codex-request codex-open-tab suspended-tab ended-session private-mode quiet-mode connect disconnect-clean`
- [ ] 6.3 The owner uses both tools with the app for five workdays and records them. [REQ-INT-001] [REQ-UI-004] Verify: `node scripts/check-record.mjs docs/verification/007-daily-use.md day-1 day-2 day-3 day-4 day-5`
