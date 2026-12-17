## Purpose

Show exactly which session needs attention and preserve its identity through concurrent activity.

## ADDED Requirements

### Requirement: REQ-SES-001 Distinct sessions

The reducer SHALL identify each session by provider, workspace and session ID. A terminal event applies only to its own turn. Ignore duplicate IDs and older sequence numbers within the same epoch.

#### Scenario: SCN-SES-001-1 Overlapping IDs

- **WHEN** two workspaces report the same session ID and one sends a stop twice
- **THEN** only its own row closes and only one completion appears

#### Scenario: SCN-SES-001-2 Late event

- **WHEN** a stop for turn A arrives after turn B started
- **THEN** turn B remains active

### Requirement: REQ-SES-002 Waiting order

The queue SHALL select the oldest pending request with a stable key as the tie breaker. Clear only a matching request. An ambiguous order or lost connection makes affected rows unknown until an authoritative update.

#### Scenario: SCN-SES-002-1 Two questions

- **WHEN** the earlier of two waiting sessions resumes with a matching request
- **THEN** the second becomes the next action and its wait time is preserved

#### Scenario: SCN-SES-002-2 Gap

- **WHEN** a producer skips a sequence number during a turn
- **THEN** the app marks the row unknown and disables any stale action

### Requirement: REQ-SES-003 Observation boundary

The helper SHALL accept one synthetic message through a local user scoped endpoint and exit within 250 ms of entry under the smoke workload. It cannot grant permission or send a tool response. The app retains metadata only.

#### Scenario: SCN-SES-003-1 No listener

- **WHEN** the helper cannot contact the endpoint
- **THEN** the helper exits within the deadline without a retry or a provider decision

#### Scenario: SCN-SES-003-2 Private payload

- **WHEN** an envelope includes raw prompt text and a secret test value
- **THEN** neither value occurs in the session store, presentation model or diagnostic output
