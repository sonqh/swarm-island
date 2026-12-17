# See waiting sessions without idle work

## Why

A developer must find the right terminal when two sessions need attention. Checking each window interrupts work. A resident panel can identify the next session while keeping the Mac quiet between events.

## What Changes

Add a native panel, a small local helper, session ordering and a repeatable resource test. Prove the path with synthetic events before enabling a live provider. See the [design](design.md) and [task list](tasks.md).

## Capabilities

### New Capabilities

- `resident-runtime` governs idle work and memory.
- `sessions` tracks events and pending questions.
- `panel` presents the next action on the selected display.

## Success

One event must reach the correct row within the p95 latency budget. A quiet app must pass the full idle protocol. A return action must target exactly one session.

## Out of scope

Provider configuration, approval, persistence, media controls, plug-ins and cloud services belong to later changes.
