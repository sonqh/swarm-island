# Let each change bring its own check for the hosted Mac

## Why

A cloud session has no Mac. Two changes of the [release epic](../006-direct-release/proposal.md) need a new check on the hosted Mac. Both would edit `.github/workflows/swift.yml`, so they could not run at the same time.

## What Changes

- One new step in the workflow, "Checks of the epic". It runs each script in `scripts/checks/`.
- A change adds a check as a new file and never edits the workflow.

## Success

The changes 009 and 011 each add a check, and `git diff` shows no change in the workflow.

## Out of scope

No change of the app. The existing steps stay as they are.
