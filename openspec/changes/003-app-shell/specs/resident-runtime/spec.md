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

#### Scenario: SCN-RES-001-3 One deadline

- **WHEN** three timed operations are pending and the earliest one is cancelled
- **THEN** exactly one deadline exists and it belongs to the next operation
