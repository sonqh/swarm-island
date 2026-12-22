## Purpose

Keep the Mac quiet between events and bound every retained resource.

## ADDED Requirements

### Requirement: REQ-RES-002 Resource bounds

The app SHALL keep at most 64 tasks and 128 open requests. A frame body has at most 16384 bytes. A new task replaces the oldest task that has ended and was read. If no such task exists, the app refuses the new one and says that the list is full.

#### Scenario: SCN-RES-002-1 Full state

- **WHEN** a new session arrives while all 64 rows are active
- **THEN** the app reports overload and keeps the previous rows intact

#### Scenario: SCN-RES-002-2 Oversized message

- **WHEN** a peer announces a payload of 16385 bytes
- **THEN** the transport refuses it before allocating the announced payload

### Requirement: REQ-RES-004 Bounded admission

The socket SHALL serve at most 16 connections at a time and close any further one at once. Each connection has one deadline of 250 ms from its acceptance to the end of the reply. At most 128 decoded frames wait for the store. A full queue gets the reply `busy`.

#### Scenario: SCN-RES-004-1 Partial connections

- **WHEN** 16 incomplete reads occupy the transport and another peer arrives
- **THEN** the transport creates no additional read task and the original slots expire at their deadlines

#### Scenario: SCN-RES-004-6 Cancelled read

- **WHEN** a stalled read expires, its owner cancels it or the transport stops
- **THEN** the read ends, its descriptor closes once and no buffer, deadline or task survives to affect the next slot owner

#### Scenario: SCN-RES-004-8 Receiver deadline

- **WHEN** a peer sends one byte every 100 ms
- **THEN** the receiver closes the connection 250 ms after its acceptance

#### Scenario: SCN-RES-004-9 Lost receipt

- **WHEN** the receiver admits a frame and the helper exits before receiving the receipt
- **THEN** the frame counts and no retry occurs

### Requirement: REQ-RES-005 Provider overhead

The report SHALL compare the same work with no hooks, with hooks and the app closed, and with hooks and the app open. The median extra time for one tool call is at most 50 ms in both cases with hooks.

#### Scenario: SCN-RES-005-1 Observer absent

- **WHEN** a configured hook fires after the app exits
- **THEN** the report includes provider latency and helper cost with no hidden retry

#### Scenario: SCN-RES-005-3 Process startup

- **WHEN** a provider launches several helpers at the same time
- **THEN** the report includes all launches, the highest number at one time and the time that the provider waited

### Requirement: REQ-RES-006 Assistant load

The app and all helpers together SHALL stay at or below 65 MiB. The workload is three active tasks and one event per second for five minutes, with the island closed. An admitted request appears within 100 ms at p95.

#### Scenario: SCN-RES-006-1 Lost request

- **WHEN** a run uses little CPU but one admitted request never appears
- **THEN** the run fails and the report names the request
