## Purpose

Qualify each adapter and keep its access within the evidence and permissions it holds.

## ADDED Requirements

### Requirement: REQ-INT-001 Live feasibility

Before M1 the team SHALL record a live trial with Claude Code CLI, Codex CLI and tmux using the M0 protocol.

#### Scenario: SCN-INT-001-1 Both sources

- **WHEN** the trial covers two worktrees with the same final name
- **THEN** each CLI contributes a live attention signal and the record identifies its version, missing fields, binding and routing result

#### Scenario: SCN-INT-001-2 Missing evidence

- **WHEN** only a synthetic fixture exists for one provider
- **THEN** the report marks the live trial incomplete and keeps the contract provisional

#### Scenario: SCN-INT-001-3 Incomplete route evidence

- **WHEN** a claimed binding lacks an exact return or any required live refusal
- **THEN** the checker rejects the matrix and names the missing trial for that binding

#### Scenario: SCN-INT-001-4 Invalid trial

- **WHEN** a report substitutes a start for an attention signal, records a wrong focus change or reports failed cleanup
- **THEN** the checker rejects the report and identifies the affected provider and trial

### Requirement: REQ-INT-002 Capabilities

The adapter SHALL offer only tested actions that the release, user, policy, connection and session permit. Limit this change to observation, requested snapshots and navigation.

#### Scenario: SCN-INT-002-1 Unverified source

- **WHEN** a new version declares permission support without a tested grant
- **THEN** no approval, reply, interrupt or dispatch action appears

#### Scenario: SCN-INT-002-2 Revoked grant

- **WHEN** a user disables an adapter while an action is pending
- **THEN** the router rejects the old action and releases the subscription

### Requirement: REQ-INT-003 Destination binding

On explicit navigation the router SHALL recheck the live session, terminal window, server generation, client, tmux window and pane. Never use a payload command as a destination.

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

### Requirement: REQ-INT-004 Reversible configuration

Setup SHALL preview the exact diff, respect managed policy and install only explicitly approved entries. Preserve unrelated edits.

#### Scenario: SCN-INT-004-1 Repeated setup

- **WHEN** a user enables the same adapter twice
- **THEN** the configuration contains one owned entry for each selected hook

#### Scenario: SCN-INT-004-2 Concurrent edit

- **WHEN** the user edits an owned entry before removal
- **THEN** removal retains the changed entry and reports the conflict without replacing other settings
