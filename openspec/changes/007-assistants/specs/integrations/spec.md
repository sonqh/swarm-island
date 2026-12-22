## Purpose

Qualify each tool and keep its access within the evidence it holds.

## ADDED Requirements

### Requirement: REQ-INT-001 Live trial

Before any runtime code of this change, the team SHALL record the trial of `docs/feasibility.md` for Claude Code in Terminal and then for Codex. A tool without a live request signal leaves the release. A failed route leaves only that route out.

#### Scenario: SCN-INT-001-2 Missing evidence

- **WHEN** only a synthetic fixture exists for one provider
- **THEN** the report marks the live trial incomplete and the app does not offer that provider

#### Scenario: SCN-INT-001-7 Failed cleanup

- **WHEN** one hook of the trial remains in the settings at the end
- **THEN** the record fails and names the file

### Requirement: REQ-INT-002 Observation only

The app SHALL only observe and navigate. No code path answers a request, returns a hook decision, sends a keystroke or starts a task. A provider version outside the tested range shows a warning in Settings and keeps working as an observer.

#### Scenario: SCN-INT-002-2 Revoked grant

- **WHEN** the user disconnects a provider while one of its requests is open
- **THEN** its rows disappear, its frames get the reply `refused` and Open does nothing

#### Scenario: SCN-INT-002-3 No decision

- **WHEN** the tests search the output of the helper for every event of every fixture
- **THEN** the output is empty in each case

### Requirement: REQ-INT-003 Terminal route

The app SHALL open a tab only if exactly one tab has the terminal device of the provider process. That process must still run in the foreground of that device. The app checks all of this again after the click. The hook text never selects a target. If a check fails, the focus stays and the app shows how to find the task.

#### Scenario: SCN-INT-003-1 Real route

- **WHEN** the user renames the window of a live session and then selects Open
- **THEN** the intended terminal and pane receive focus and no command runs there

#### Scenario: SCN-INT-003-3 New session in the same pane

- **WHEN** session A ends, B starts in the same shell and the user selects the row of A
- **THEN** the focus stays and the row of A says "Session ended"

#### Scenario: SCN-INT-003-7 Two tmux clients

- **WHEN** two terminal tabs show the same tmux session
- **THEN** the app selects the pane in tmux only if exactly one client is attached, and otherwise shows how to find it

#### Scenario: SCN-INT-003-8 Automation refused

- **WHEN** the user refuses the Automation permission for Terminal
- **THEN** the app opens no tab, explains the setting and offers to open Terminal

#### Scenario: SCN-INT-003-9 Suspended assistant

- **WHEN** the user suspends the assistant with Ctrl-Z and then selects Open
- **THEN** the focus stays and the app shows how to find the task

#### Scenario: SCN-INT-003-10 Suspended tmux client

- **WHEN** the assistant runs in a tmux pane, the user suspends the only tmux client and then selects Open
- **THEN** the focus and the selected pane stay, and the app shows how to find the task

### Requirement: REQ-INT-004 Reversible configuration

Setup SHALL show the exact lines before it writes, respect managed policy and keep every other entry. Disconnect removes only entries that point to our helper and are unchanged. A file that changed since the preview stops the write.

#### Scenario: SCN-INT-004-1 Repeated setup

- **WHEN** a user enables the same adapter twice
- **THEN** the configuration contains one owned entry for each selected hook

#### Scenario: SCN-INT-004-2 Concurrent edit

- **WHEN** the user edits an owned entry before removal
- **THEN** removal retains the changed entry and reports the conflict without replacing other settings

#### Scenario: SCN-INT-004-4 Unreadable file

- **WHEN** the settings file is not valid JSON
- **THEN** the app writes nothing and shows the lines for a manual change

### Requirement: REQ-INT-005 Honest action label

Each action SHALL name what the click does. "Open terminal" opens an exact tab or pane. "Open Claude" opens the app alone. "How to find it" gives instructions. A click never falls back to a weaker action by itself.

#### Scenario: SCN-INT-005-1 App only

- **WHEN** a session runs in the desktop app and no exact link is proven
- **THEN** the button says "Open Claude" and the message adds "Find “Report” in its sidebar"

#### Scenario: SCN-INT-005-5 Failed tab

- **WHEN** the check after the click fails for a terminal tab
- **THEN** the app shows instructions and does not bring the terminal to the front
