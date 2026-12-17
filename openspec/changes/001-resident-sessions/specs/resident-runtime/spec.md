## Purpose

Keep the Mac quiet between events and bound every retained resource.

## ADDED Requirements

### Requirement: REQ-RES-001 Idle work

While idle the app SHALL issue zero recurring polls, helper launches, system probes, frame requests and repeated timer callbacks. Release subscriptions when their owner stops. A deadline needs a pending operation and ends with that operation.

#### Scenario: SCN-RES-001-1 Quiet clock

- **WHEN** the test advances a fake clock by 30 minutes after the last event
- **THEN** the counters for scheduled work, external reads and render requests stay unchanged

#### Scenario: SCN-RES-001-2 Repeated activation

- **WHEN** the panel opens and closes 1000 times and its owner stops
- **THEN** each observer has one cancellation and no callbacks remain

### Requirement: REQ-RES-002 Resource bounds

The app SHALL bound pending envelopes at 128, session rows at 64 and recent event IDs at 512. Each input payload must fit in 16 KiB. Reject overflow explicitly. Keep every live request until its matching transition or a clear action.

#### Scenario: SCN-RES-002-1 Full state

- **WHEN** a new session arrives while all 64 rows are active
- **THEN** the app reports overload and keeps the previous rows intact

#### Scenario: SCN-RES-002-2 Oversized message

- **WHEN** a peer announces a payload of 16385 bytes
- **THEN** the transport refuses it before allocating the announced payload

### Requirement: REQ-RES-003 Device acceptance

The release build SHALL meet every threshold in the device protocol in `docs/performance.md`. Combine helper and app costs. Qualify each measurement with a workload, build, machine and unit. Record missing observations as pending.

#### Scenario: SCN-RES-003-1 Incomplete run

- **WHEN** an idle trace lacks process or frame attribution
- **THEN** the release report identifies the missing counters and withholds a pass

#### Scenario: SCN-RES-003-2 Lost events

- **WHEN** a replay consumes less CPU because it lost an accepted request
- **THEN** the report fails the run and identifies the missing request
