# Architecture

The application owns its event loop. A short lived helper forwards a bounded envelope from an explicitly configured hook. The first change exercises the same boundary with synthetic data. An envelope changes session state, which may change a small presentation value. Nothing schedules a periodic refresh.

## Target map

| Path | Owns | May import |
| --- | --- | --- |
| `Sources/TurnPerchCore/` | Value types, reducer, queue and resource limits | Swift standard library and Foundation |
| `Sources/TurnPerchAgents/` | Event validation, provider mapping and local transport | Core, Foundation, Darwin |
| `Sources/TurnPerchSystem/` | Display, power, wake and lock notifications | Core and native macOS frameworks |
| `Sources/TurnPerchApp/` | App entry, NSPanel, menu bar and SwiftUI views | Core, Agents, System |
| `Sources/TurnPerchHook/` | Read one bounded message, send and exit | Thin wire types, Darwin and Foundation |
| `Tests/` | Tests by target and integration tests | Targets under test |
| `Benchmarks/` | Replay, latency and trace readers | Public test boundaries |
| `Tests/Fixtures/` | Small synthetic examples | Data only |

Introduce `Package.swift` in the first task. Use Swift 6 concurrency checks and an app bundle for Mac verification. Compile only the targets that have sources. Keep the helper free of UI, database and inference code. Add a separate wire target only if a measured dependency requires it.

## Event path

1. Read a length prefixed UTF8 JSON envelope from a local Unix socket in a user owned directory with mode 0700. Require a socket with mode 0600 and a matching peer UID. Avoid following links. Reject oversized lengths before allocation. Use a 250 ms end to end deadline and close on partial input. A failed observation exits without replying to any permission prompt.
2. Require version 1, provider, workspace, session, epoch, turn, event ID, sequence and kind. Treat identifiers as opaque bounded tokens. Allow a configured display alias. Drop unknown payload fields. Exclude prompts, command output, secrets and raw file paths from state and diagnostics.
3. An actor serializes the reducer. Use the tuple of provider, workspace and session for identity. Order a session epoch by a provider supplied monotonic sequence. A new epoch needs an explicit start. If order cannot be established, mark the state unknown until an authoritative event or manual refresh arrives. Wall time does not define causality.
4. Keep a bounded recent ID ring with a set for membership. Reject duplicate IDs and sequence numbers at or below the high water mark. A late stop for one turn cannot close a newer turn. A missing start or gap invalidates control actions. Keep terminal high water marks within the session cap. After eviction only a fresh start can recreate the session.
5. Publish an immutable display value on the main actor only when the visible fields change. Coalesce superseded progress values per session within one run loop turn. Process terminal states and waiting requests in order. Preserve every accepted decision. Compare the next compact value before invalidating a view.

## Failure and ownership

| Resource | Owner | Bound and release |
| --- | --- | --- |
| Pending messages | Transport actor | 128 envelopes. Reject excess with an explicit busy response. The helper never retries in a loop. |
| Dedupe state | Session actor | 512 recent event IDs globally. Release on clear and quit. |
| Session metadata | Session actor | 64 rows. Evict the oldest terminal row first. If all rows are active, refuse the new start and display an overload warning. |
| Display subscriptions | System coordinator | One observer per enabled event source. Revoke on teardown and replace on display change. |
| Panel | App coordinator | One visible panel. Cancel hover work and release large content on close, lock or disconnect. |
| Delayed work | Interaction owner | One cancellable deadline for an actual interaction. No recurring schedule. |

The first change keeps metadata in memory. The app starts with no session data after a restart. If durable history earns a separate requirement, persist only the approved projection with a byte limit and a retention rule. Do not scan history at startup.

## State and effects

| Event | Prior state | New state | Effect |
| --- | --- | --- | --- |
| Start | Absent or terminal | Running | Establish a new epoch. |
| Needs input or approval | Running | Waiting | Add one item with request identity. |
| Resume | Waiting, matching turn and request | Running | Remove only the matching item. |
| Completed, failed or interrupted | Live, matching turn | Terminal | Remove any request for that turn. |
| Transport loss or sequence gap | Live | Unknown | Remove actions and keep a compact status. |
| User clears data | Any | Absent | Release rows, tokens and view state. |

Provide a clock, transport, event source and session opener as injected boundaries. A valid user action with one matched terminal may open it. If the mapping is missing or ambiguous, keep the selection and display the provider's resume instructions. Never run a command assembled from a payload.
