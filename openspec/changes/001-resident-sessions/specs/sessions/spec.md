## Purpose

Keep turn execution, pending attention and confidence independent across concurrent sessions.

## ADDED Requirements

### Requirement: REQ-SES-001 Distinct sessions

The reducer SHALL scope each session to the provider instance, stable workspace scope and session ID. A turn or branch can end only its own work.

#### Scenario: SCN-SES-001-1 Overlapping IDs

- **WHEN** two workspaces report the same session ID and one sends a stop twice
- **THEN** only its own turn ends and only one completion appears

#### Scenario: SCN-SES-001-2 Late event

- **WHEN** a stop for turn A arrives after turn B started
- **THEN** turn B remains active

#### Scenario: SCN-SES-001-3 Child completion

- **WHEN** a child stops while its parent runs in the same session
- **THEN** the parent stays active and unrelated waits remain

#### Scenario: SCN-SES-001-4 Compact and fork

- **WHEN** a source reports compaction during a turn and later forks a session
- **THEN** compaction retains the current wait and the fork gets a separate identity

### Requirement: REQ-SES-002 Waiting order

The queue SHALL select the oldest confirmed wait with a stable tie breaker. Keep the original wait time for each unresolved request. Use possible waits only after confirmed ones.

#### Scenario: SCN-SES-002-1 Two questions

- **WHEN** the earlier of two waiting sessions resumes with a matching request
- **THEN** the other request becomes the next action and retains its original wait time

#### Scenario: SCN-SES-002-2 Gap

- **WHEN** a producer skips a number in a stream that guarantees consecutive values
- **THEN** the affected row becomes uncertain and loses stale actions

#### Scenario: SCN-SES-002-3 Concurrent requests

- **WHEN** a single turn opens A and B before resolving A
- **THEN** B remains pending with its original wait time

### Requirement: REQ-SES-003 Observation boundary

The helper SHALL forward at most one filtered frame and exit within 250 ms of entry under the smoke workload. Never return a provider decision.

#### Scenario: SCN-SES-003-1 No listener

- **WHEN** the helper cannot contact the endpoint
- **THEN** the helper exits within the deadline without a retry or a provider decision

#### Scenario: SCN-SES-003-2 Private payload

- **WHEN** the user has not consented to excerpts and a hook includes prompt text, a question, a command, a path and a secret test value
- **THEN** no marked value crosses IPC or reaches state, UI, diagnostics or the report

#### Scenario: SCN-SES-003-3 Untrusted peer

- **WHEN** a peer with the same UID claims a trusted source and submits a closure or a destination through the hook socket
- **THEN** the request stays pending, the binding stays unchanged and no reserved queue slot or control grant goes to the peer

#### Scenario: SCN-SES-003-4 Stalled exchange

- **WHEN** stdin stalls or the listener withholds a receipt under the smoke workload
- **THEN** the helper exits within 250 ms of entry without retrying or returning model context or a permission decision

#### Scenario: SCN-SES-003-5 Forged duplicate

- **WHEN** a hook presents the ID and sequence of a later trusted closure
- **THEN** the hint cannot suppress the trusted event, advance its counter or close the request

#### Scenario: SCN-SES-003-6 Consented excerpt

- **WHEN** the user has consented and a hook includes a user prompt, a question of 2000 bytes and a command of 5000 bytes
- **THEN** only a marked excerpt of at most 1536 bytes and a notice about the long command cross IPC
- **AND** neither text reaches storage, diagnostics or the report

### Requirement: REQ-SES-004 Source ordering

The reducer SHALL respect the documented ordering scope and treat absent correlation as uncertainty. Never infer causality from delivery time.

#### Scenario: SCN-SES-004-1 Unordered signals

- **WHEN** two identical hints arrive without a sequence or request ID
- **THEN** one session indicates a possible wait with no confirmed count or reply action

#### Scenario: SCN-SES-004-2 Sparse sequence

- **WHEN** a monotonic source that permits gaps reports 2 and then 9
- **THEN** the jump alone causes no loss warning

#### Scenario: SCN-SES-004-3 Delayed open

- **WHEN** a trusted closure precedes its matching open and more than 512 unrelated event IDs arrive
- **THEN** the old request never becomes actionable again

### Requirement: REQ-SES-005 Recovery

The registry SHALL distinguish a complete helper exchange from loss of a live stream. Reconcile only from a fresh authoritative source.

#### Scenario: SCN-SES-005-1 Orderly EOF

- **WHEN** a helper exits after receiving its receipt
- **THEN** the row retains its observation and the transport releases its slot

#### Scenario: SCN-SES-005-2 Stream loss

- **WHEN** a live stream disconnects while another source remains connected
- **THEN** only the affected state loses confidence and its grants expire without polling

#### Scenario: SCN-SES-005-3 Late snapshot

- **WHEN** a snapshot returns after newer evidence or a user clear
- **THEN** it cannot overwrite newer state or restore cleared rows

#### Scenario: SCN-SES-005-4 Missing start

- **WHEN** the observer starts during a turn or wakes without a provider baseline
- **THEN** the row stays unconfirmed until sufficient evidence arrives or a requested snapshot establishes state

#### Scenario: SCN-SES-005-5 Revoked handle

- **WHEN** a private adapter callback arrives after the app replaces its generation
- **THEN** no request, binding, grant or reserved admission changes in the new generation

#### Scenario: SCN-SES-005-6 Long silence

- **WHEN** a running session produces no events for an hour
- **THEN** no stall alert, periodic refresh, automatic restart or stop action occurs
