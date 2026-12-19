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

The app SHALL bound pending envelopes at 128, session rows at 64 and recent event IDs at 512. Each normalized frame body must fit in 16 KiB. Reject overflow explicitly. Keep every live request until its matching transition or a clear action. Limit subscriptions and snapshots to one each per enabled source across at most 64 sources.

#### Scenario: SCN-RES-002-1 Full state

- **WHEN** a new session arrives while all 64 rows are active
- **THEN** the app reports overload and keeps the previous rows intact

#### Scenario: SCN-RES-002-2 Oversized message

- **WHEN** a peer announces a payload of 16385 bytes
- **THEN** the transport refuses it before allocating the announced payload

#### Scenario: SCN-RES-002-3 Subscription ownership

- **WHEN** 64 enabled sources each have a pending snapshot and another source or duplicate request arrives
- **THEN** the app refuses excess work before connection, holds one subscription and one snapshot per source at most and releases both on disable

### Requirement: REQ-RES-003 Device acceptance

The release build SHALL meet every threshold in the device protocol in `docs/performance.md`. Combine helper and app costs. Qualify each measurement with a workload, build, machine and unit. Record missing observations as pending.

#### Scenario: SCN-RES-003-1 Incomplete run

- **WHEN** an idle trace lacks process or frame attribution
- **THEN** the release report identifies the missing counters and withholds a pass

#### Scenario: SCN-RES-003-2 Lost events

- **WHEN** a replay consumes less CPU because it lost an accepted request
- **THEN** the report fails the run and identifies the missing request

#### Scenario: SCN-RES-003-3 Daily footprint

- **WHEN** the combined footprint peaks above 65 MiB in any five minute trial with one, two or three active sessions
- **THEN** the report fails that run even if idle and ten session workloads pass

#### Scenario: SCN-RES-003-4 Time to interact

- **WHEN** 100 openings by click or shortcut yield a p95 above 100 ms to the first usable frame for either input
- **THEN** the report fails that input separately from helper latency

### Requirement: REQ-RES-004 Bounded admission

The transport SHALL reserve a read slot before reading a body or creating a task. Apply the queue limits after decoding and source classification. Enforce the global resource limits in `docs/architecture.md`.

#### Scenario: SCN-RES-004-1 Partial connections

- **WHEN** 16 incomplete reads occupy the transport and another peer arrives
- **THEN** the transport creates no additional read task and the original slots expire at their deadlines

#### Scenario: SCN-RES-004-2 Reserved capacity

- **WHEN** 120 ordinary envelopes wait and a trusted closure arrives
- **THEN** the closure can use one of eight reserved slots without dropping an accepted request

#### Scenario: SCN-RES-004-3 Oversized stdin

- **WHEN** a hook supplies more than 1 MiB on stdin
- **THEN** the helper stops reading without forwarding partial data or issuing a provider decision

#### Scenario: SCN-RES-004-4 State saturation

- **WHEN** a live request or closure marker would exceed its global cap
- **THEN** the registry reports overload or invalidates the affected generation without reviving stale actions

#### Scenario: SCN-RES-004-5 Full queue

- **WHEN** 120 ordinary frames and eight trusted closures fill the queue and another trusted closure arrives
- **THEN** admission reports overload, preserves all admitted frames and marks the affected state uncertain

#### Scenario: SCN-RES-004-6 Cancelled read

- **WHEN** a stalled read expires, its owner cancels it or the transport stops
- **THEN** the read ends, its descriptor closes once and no buffer, deadline or task survives to affect the next slot owner

#### Scenario: SCN-RES-004-7 Simultaneous pressure

- **WHEN** 16 partial hook reads and 120 ordinary frames remain while nine valid trusted closures race before reduction
- **THEN** exactly eight enter through the private adapter path and one refusal invalidates affected actions without losing any accepted wait

#### Scenario: SCN-RES-004-8 Receiver deadline

- **WHEN** a peer stalls during header, body or receipt write and makes partial progress before expiry
- **THEN** the receiver cancels at 250 ms from acceptance without renewal and withholds slot reuse until cleanup finishes

#### Scenario: SCN-RES-004-9 Lost receipt

- **WHEN** the receiver admits a frame and the helper exits before receiving the receipt
- **THEN** the admission stands, the sender records uncertainty and no automatic retry occurs

### Requirement: REQ-RES-005 Provider overhead

The release report SHALL compare provider work with and without the integration across the five configurations in `docs/performance.md`.

#### Scenario: SCN-RES-005-1 Observer absent

- **WHEN** a configured hook fires after the app exits
- **THEN** the report includes provider latency and helper cost with no hidden retry

#### Scenario: SCN-RES-005-2 Inconsistent work

- **WHEN** a comparison omits a source request or counts an uncertain receipt as a confirmed delivery
- **THEN** the report rejects the comparison and identifies the discrepancy

#### Scenario: SCN-RES-005-3 Process startup

- **WHEN** a provider launches several helpers and some cannot obtain a read slot
- **THEN** the report includes all launches, peak concurrency, startup time, time inside each helper and provider blocking time separately
