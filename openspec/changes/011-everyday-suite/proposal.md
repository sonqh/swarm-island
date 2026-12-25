# Measure the release build

## Why

Nobody knows the cost of the everyday features, because the idle run of change 004 was deferred. A release needs these numbers. This is one part of the [release epic](../006-direct-release/proposal.md).

## What Changes

- `Benchmarks/run.sh --suite everyday` measures the app and compares each value with its limit.
- A build with the flag `BENCH` measures the time to the first frame. The released app has no measurement code.

## Capabilities

### Modified Capabilities

- `resident-runtime` gets the acceptance limits for the device.

## Success

The self test on the hosted Mac runs a short suite. The report fails for a missing value and for a value over its limit.

## Out of scope

The real numbers need the owner's Mac and come in task 006/2.2.
