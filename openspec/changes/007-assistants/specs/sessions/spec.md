## Purpose

Show what each task does and what it waits for, and never claim more than the evidence.

## ADDED Requirements

### Requirement: REQ-SES-001 Distinct sessions

The app SHALL identify a task by its provider and session ID. A child agent belongs to its session. An event changes only its own task, and an event of a child never ends the parent.

#### Scenario: SCN-SES-001-3 Child completion

- **WHEN** a child stops while its parent runs in the same session
- **THEN** the parent stays active and unrelated waits remain

#### Scenario: SCN-SES-001-5 Same project name

- **WHEN** two sessions run in two folders with the same name
- **THEN** the list has two rows, and each row also shows its start time

#### Scenario: SCN-SES-001-6 Repeated stop

- **WHEN** the same stop event arrives twice
- **THEN** one result appears and one message is shown

### Requirement: REQ-SES-002 Waiting order

The app SHALL order open requests by their start time, the oldest first, and keep that time until the request closes. Possible requests come after reported ones. The session ID breaks a tie.

#### Scenario: SCN-SES-002-1 Two questions

- **WHEN** the earlier of two waiting sessions continues
- **THEN** the other request becomes the first one and keeps its start time

#### Scenario: SCN-SES-002-4 Reminder

- **WHEN** a reminder arrives about a request that is already open
- **THEN** the count and the start time stay the same and no second message appears

### Requirement: REQ-SES-003 Observation boundary

The helper SHALL send at most one filtered frame and exit within 250 ms of its start. It prints nothing, always exits with code 0 and never returns a decision. Without consent it sends no text from the provider.

#### Scenario: SCN-SES-003-1 No listener

- **WHEN** the helper cannot contact the endpoint
- **THEN** the helper exits within the deadline without a retry or a provider decision

#### Scenario: SCN-SES-003-2 Private payload

- **WHEN** the user has not consented to excerpts and a hook includes prompt text, a question, a command, a path and a secret test value
- **THEN** no marked value crosses IPC or reaches state, UI, diagnostics or the report

#### Scenario: SCN-SES-003-4 Stalled exchange

- **WHEN** stdin stalls or the listener sends no reply
- **THEN** the helper exits within 250 ms of its start with code 0 and an empty output

#### Scenario: SCN-SES-003-6 Consented excerpt

- **WHEN** the user has consented and a hook includes a user prompt, a question of 2000 bytes and a command of 5000 bytes
- **THEN** only a marked excerpt of at most 1536 bytes and a notice about the long command cross IPC
- **AND** neither text reaches storage, diagnostics or the report

### Requirement: REQ-SES-004 Evidence level

A request SHALL be "reported" only if macOS shows a running process of that provider above the process that sent it. Then the text says "Claude needs you". Any other signal is "possible" and says "Claude may need you". No level allows an answer or an approval.

#### Scenario: SCN-SES-004-4 Real provider

- **WHEN** a hook of a running Claude Code process reports a permission prompt
- **THEN** the request is reported and names Claude

#### Scenario: SCN-SES-004-5 Other process

- **WHEN** a script of the same user sends a valid frame that claims to be Codex
- **THEN** the request is at most possible, has no route and cannot close a reported request

### Requirement: REQ-SES-005 Closing a request

A request SHALL close with the next event of the same agent in the same session. The end of the session or of the provider process also closes it. Until then the app shows when it began. A long silence never closes a request and never raises an alert.

#### Scenario: SCN-SES-005-6 Long silence

- **WHEN** a running session produces no events for an hour
- **THEN** no stall alert, periodic refresh, automatic restart or stop action occurs

#### Scenario: SCN-SES-005-7 Answer in the terminal

- **WHEN** the user allows a command in the terminal and the tool finishes later
- **THEN** the request closes with that event, and until then its row shows "Asked at 10:15"

#### Scenario: SCN-SES-005-8 Other agent

- **WHEN** one child agent waits and another child agent finishes a tool
- **THEN** the request stays open

#### Scenario: SCN-SES-005-9 Killed terminal

- **WHEN** the provider process of a waiting session ends without an event
- **THEN** the request closes and the row says "Session ended"
