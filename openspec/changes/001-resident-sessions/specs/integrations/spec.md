## Purpose

Qualify each adapter and keep its access within the evidence and permissions it holds.

## ADDED Requirements

### Requirement: REQ-INT-001 Live feasibility

Before M1 the team SHALL record the planned desktop, plain CLI and tmux matrix for Claude Code and Codex under the M0 protocol. Require live attention and an exact route per CLI plus a usable desktop path. Stop for scope review on a gap.

#### Scenario: SCN-INT-001-1 Both sources

- **WHEN** the trial covers two worktrees with the same final name
- **THEN** each CLI contributes a live attention signal and the record identifies its version, missing fields, binding and routing result

#### Scenario: SCN-INT-001-2 Missing evidence

- **WHEN** only a synthetic fixture exists for one provider
- **THEN** the report marks the live trial incomplete and keeps the contract provisional

#### Scenario: SCN-INT-001-3 Incomplete route evidence

- **WHEN** a claimed exact binding lacks an exact return or any required live refusal
- **THEN** the checker rejects the matrix and names the missing trial for that binding

#### Scenario: SCN-INT-001-4 Invalid trial

- **WHEN** a report substitutes a start for an attention signal, records a wrong focus change or reports failed cleanup
- **THEN** the checker rejects the report and identifies the affected provider and trial

#### Scenario: SCN-INT-001-5 Missing planned case

- **WHEN** a planned row is absent, repeated, unmeasured or has zero attempts
- **THEN** the checker withholds a pass and reports the key even if all submitted successes have the right focus

#### Scenario: SCN-INT-001-6 No usable desktop path

- **WHEN** both CLIs pass but no desktop host provides real attention and reversible GUI setup
- **THEN** the desktop claim stays disabled and M1 awaits scope review

### Requirement: REQ-INT-002 Capabilities

The adapter SHALL offer only tested actions that the release, user, policy, connection and session permit. Limit this change to observation, requested snapshots and navigation.

#### Scenario: SCN-INT-002-1 Unverified source

- **WHEN** a new version declares permission support without a tested grant
- **THEN** no approval, reply, interrupt or dispatch action appears

#### Scenario: SCN-INT-002-2 Revoked grant

- **WHEN** a user disables an adapter while an action is pending
- **THEN** the router rejects the old action and releases the subscription

### Requirement: REQ-INT-003 Destination binding

On explicit navigation the router SHALL recheck the selected action, grant, registration and destination identity at dispatch. For an exact route require the same live session. CLI routes require the terminal window and tab. For tmux also require server generation, client, window and pane. Never use a payload command as a destination.

#### Scenario: SCN-INT-003-1 Real route

- **WHEN** the selected live pane has one trusted binding after a window rename
- **THEN** the intended terminal and pane receive focus and no command runs there

#### Scenario: SCN-INT-003-2 Reused pane

- **WHEN** a server restarts with the same pane ID or two clients match
- **THEN** SwarmIsland refuses to move focus and provides instructions

#### Scenario: SCN-INT-003-3 New session in the same pane

- **WHEN** session A ends, B starts in the same shell and the user selects the old binding for A
- **THEN** focus stays unchanged and the user sees instructions until a new selection with a valid binding

#### Scenario: SCN-INT-003-4 Missing request ID

- **WHEN** a hint lacks a request ID and the user selects a session with a separate trusted binding
- **THEN** only the bound destination receives focus and the hint adds no confirmed request or permission action

#### Scenario: SCN-INT-003-5 Replacement during dispatch

- **WHEN** the live owner changes between selection and activation or the host cannot protect that interval
- **THEN** the route stays disabled or refuses without moving focus and never falls back to app activation

#### Scenario: SCN-INT-003-6 Wrong keyboard recipient

- **WHEN** the correct window is frontmost but another tab or input would receive typing
- **THEN** the exact return fails even if the host reported success

### Requirement: REQ-INT-004 Reversible configuration

Setup SHALL preview the exact diff, respect managed policy and install only explicitly approved entries. Preserve unrelated edits.

#### Scenario: SCN-INT-004-1 Repeated setup

- **WHEN** a user enables the same adapter twice
- **THEN** the configuration contains one owned entry for each selected hook

#### Scenario: SCN-INT-004-2 Concurrent edit

- **WHEN** the user edits an owned entry before removal
- **THEN** removal retains the changed entry and reports the conflict without replacing other settings

#### Scenario: SCN-INT-004-3 Interrupted trial

- **WHEN** the user cancels after enabling a probe and editing an unrelated setting
- **THEN** cleanup preserves that edit, releases the probe resources and reports any remaining owned entry as a failure

### Requirement: REQ-INT-005 Host specific routes

The router SHALL limit each version and host to its independently proven action. Distinguish an exact conversation, app activation, terminal tab, tmux pane and manual instructions.

#### Scenario: SCN-INT-005-1 App only

- **WHEN** an app has a trusted activation grant but no thread binding
- **THEN** the action names the app and the trial grants no credit for an exact return

#### Scenario: SCN-INT-005-2 Host isolation

- **WHEN** a local Codex thread or Claude Code desktop path passes
- **THEN** cloud, Chat and Cowork remain disabled and a hook URL cannot select a conversation

#### Scenario: SCN-INT-005-3 No tmux

- **WHEN** a plain terminal has a unique live tab and tmux is absent
- **THEN** only the registered tab receives keyboard focus on selection and no tmux command runs

#### Scenario: SCN-INT-005-4 Unverified destination

- **WHEN** a local thread ID is unknown or its handler is unknown
- **THEN** the app offers instructions without invoking a URL or changing focus
