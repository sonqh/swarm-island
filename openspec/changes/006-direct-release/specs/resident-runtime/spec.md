## Purpose

Keep the Mac quiet between events and bound every retained resource.

## ADDED Requirements

### Requirement: REQ-RES-003 Device acceptance

The release build SHALL meet every threshold for its features in `docs/performance.md`. Add the cost of each helper to the cost of the app. Qualify each measurement with a workload, build, machine and unit. Record missing observations as pending.

#### Scenario: SCN-RES-003-1 Incomplete run

- **WHEN** an idle trace lacks process or frame attribution
- **THEN** the release report identifies the missing counters and withholds a pass

#### Scenario: SCN-RES-003-4 Time to interact

- **WHEN** 100 openings by click or shortcut yield a p95 above 100 ms to the first usable frame for either input
- **THEN** the report fails that input separately from helper latency

#### Scenario: SCN-RES-003-5 Helper included

- **WHEN** the app uses 45 MiB and the music helper uses 9 MiB during the idle run
- **THEN** the report shows 54 MiB and fails the limit of 50 MiB
