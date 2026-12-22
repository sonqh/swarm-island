# ADR-007 Ship a direct download first

Status: accepted. Date: 2026-12-22.

The Mac App Store requires a sandbox and public APIs. That would change hook setup, transport, terminal routes and music, and it would remove the return to an exact tab. The owner chose to keep the original design and to look at the store later.

Ship the first release as a signed and notarized download from GitHub. Keep the Unix socket, the reviewed edits to provider settings, the exact terminal routes and the [Now Playing adapter](ADR-006-now-playing-source.md).

[Change 002](../openspec/changes/002-mac-app-store/proposal.md) holds the plan for the store and the conditions to open it. It has no approval.

## Keep the later cost low

No Swift code exists yet, so nothing needs a rewrite today. Follow the target boundaries in the [architecture](../docs/architecture.md), so that a store edition replaces four parts and keeps the rest:

- Only the agents target knows the transport and the provider settings.
- Only the system target selects a terminal tab or pane.
- Music arrives through one source type that the views do not know.

Do not add an abstraction for the store before change 002 opens.
