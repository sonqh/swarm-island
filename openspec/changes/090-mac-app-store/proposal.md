# Offer SwarmIsland in the Mac App Store

**Deferred by the owner on 2026-12-22.** Do not start a task from this change. [ADR-007](../../../decisions/ADR-007-mac-app-store.md) explains the choice.

## Why

Some people install Mac apps only from the App Store. The store also handles signing, updates and payment. The present design cannot enter it, because the store requires a sandbox and public APIs.

## What Changes

- Provider plugins replace edits to the settings of Claude Code and Codex.
- A listener on `127.0.0.1` with a token replaces the Unix socket and the helper.
- A browser extension replaces the Now Playing adapter.
- The island opens a terminal app. It cannot select an exact tab or tmux pane.

## Capabilities

### New Capabilities

- `distribution` defines what the App Store edition can read, receive and open.

## Success

A sandboxed build passes the five checks in the [design](design.md) on the owner's Mac. App Review accepts the first submission or names a problem that we can fix without the loss of provider state.

## When to open this change

Open it after change 007, when the direct download works in daily use and one of these is true:

- Users ask for the App Store, or cannot install the direct download at work.
- The Now Playing adapter stops working on a new macOS version.

## Out of scope

This change adds no payment, account or telemetry. The direct download keeps every feature it has.
