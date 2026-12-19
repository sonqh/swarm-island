# Architecture

SwarmIsland will run as one native macOS app with a small helper for command hooks. Swift 6 isolation keeps mutable session state in one actor. A hook may report a signal. Only a trusted destination binding and an explicit user action can move focus.

## Ownership

| Target | Responsibility | Dependencies |
| --- | --- | --- |
| `Sources/SwarmIslandCore/` | Value types, reducer, attention order and resource limits | Swift and Foundation |
| `Sources/SwarmIslandAgents/` | Local ingress, provider adapters, capability policy and normalization | Core, Foundation and Darwin |
| `Sources/SwarmIslandSystem/` | Navigation, screen, lock, power and wake events | Core and native macOS frameworks |
| `Sources/SwarmIslandApp/` | Composition, menu bar, NSPanel, SwiftUI and action routing | Core, Agents and System |
| `Sources/SwarmIslandHook/` | Read one input, filter metadata, send one frame and exit | Minimal wire types, Darwin and Foundation |
| `Tests/` and `Benchmarks/` | Isolated tests, synthetic fixtures and external measurement | Targets under test |

Keep provider details outside the reducer and views. Inject clocks, transports, target lookup and system event sources. The helper needs no UI, inference engine or database. Add a shared wire target only if a measured dependency warrants it.

## Event and action paths

1. A hook filters the input before IPC. A connected adapter may instead supply a discriminated snapshot or stream event. The [wire proposal](../openspec/changes/001-resident-sessions/design.md) defines the boundary.
2. Reserve a transport slot before reading a body or creating a task. Establish the source and classify the frame before queue admission.
3. Apply one transition inside the session actor without suspension. Emit immutable state and effect values. Execute effects outside the transition.
4. Compare the next visible value with the last one. Send only changed values to MainActor. Coalesce intermediate progress within one run loop turn after reducing all transitions.
5. Recheck the selected key, grant, registration generation and live session at the action boundary. Refuse a stale or ambiguous binding. Do not execute an instruction supplied by a hook.

## Data model

| Value | Identity and lifetime |
| --- | --- |
| Source | Provider plus a local instance for account, machine or endpoint. An adapter owns each connection generation. |
| Session | Source, stable workspace scope and session ID. Use a source scope only when the provider guarantees unique IDs there. Never key by current directory or title. |
| Turn and branch | Optional turn, agent and parent IDs within a session. A prompt ID is a correlation clue unless the adapter proves stronger semantics. |
| Observation | Kind, origin, receipt time on a monotonic clock and optional source ordering data. A local receipt counter orders processing only. |
| Request | Source, generation, session, branch and turn when required, plus a unique provider request ID. Preserve its first observed wait time. |
| Destination | Trusted registration of an opaque handle, target type and generation. Separate this handle from the data the hook sends. |

The ingress allowlist includes the version, provider, configured instance alias, stable workspace token, session token and kind. Permit only the optional correlation fields from the wire proposal. Never accept executable paths, shell input, arbitrary URLs or provider text as destinations. Keep prompt text, tool input, transcripts, raw paths, secrets and command output out of IPC, diagnostics and state.

## Trust and admission

The receiver assigns the channel and its generation. Treat every hook socket connection as a source of hints, even when the peer UID matches. A hook cannot register a destination, close a confirmed request or establish a trusted baseline. Only a trusted adapter can supply authoritative evidence within its own scope.

1. Claim one of 16 transport slots before creating a read task. Reject an excessive length before allocating the body.
2. Decode the frame and reject malformed input within that slot. Keep partial reads out of the queue. Classify each event from the trusted channel and its evidence, independent of the claimed kind.
3. Reserve a queue slot and transfer the frame in one operation. Allow at most 120 ordinary frames and 128 frames in total. Only trusted closures and recovery events may use the eight reserved slots.
4. Return `busy` when no eligible slot remains. Never displace an accepted wait. Mark affected state uncertain if a trusted transition cannot enter the queue.

Each transport slot owns its descriptor, buffer, read task and deadline through the exchange. On expiry, cancellation or shutdown, interrupt pending I/O and cancel the deadline. Release the descriptor and slot exactly once when the operation ends. A late callback cannot affect a reused slot. Queue ownership ends separately on reduction or refusal.

## Three independent state dimensions

- Execution tracks running, completed, interrupted, failed or unknown for each turn and branch.
- Attention holds a possible wait and a set of confirmed requests. A reminder cannot increase the confirmed count.
- Confidence records observed, confirmed or out of sync. It applies to the source and facts it supports.

A parent can run while a child waits. Closing one request preserves every other wait. A confirmed terminal transition retires only matching work. A tool result and a permission decision are separate facts.

## Ordering and recovery

| Evidence | Reducer behavior |
| --- | --- |
| Unordered hook | Record a hint. Never invent source order or a unique request from text. Late hints cannot reopen closed requests. |
| Monotonic counter | Ignore an equal or older counter within its documented scope. A jump alone need not mean loss. |
| Contiguous stream | A gap makes dependent rows uncertain. Disable live actions until a trusted snapshot or explicit source reset. |
| Authoritative snapshot | Inspect scope, generation and freshness. Replace only covered state. A delayed response cannot overwrite a newer observation. |
| Normal helper EOF | Release that connection. Preserve the observation. |
| Unexpected stream loss | Revoke only dependent grants. Keep unresolved metadata and label it uncertain. |
| Resume, fork or compact | Use the adapter's documented semantics. A new start event alone cannot discard a live wait. |
| Clear or quit | Release state, subscriptions and buffers. Invalidate registrations and discard late effects from the old generation. |

Keep an ID ring and membership set for recent duplicates. Retain closed request IDs separately until a trusted boundary makes replay impossible. At capacity, invalidate the affected generation before dropping those markers. Require a new trusted baseline before it can confirm requests again. Never revive evicted state from an unverified late event.

Use dictionaries for identity and a bounded scan for the oldest wait across 64 rows. Prefer a stable ordering key on ties. Use a heap only if measurement justifies the extra state.

## Proposed resource limits

These are design limits to test in M0 and M1. Each global limit applies across providers. A connection slot includes its read task and partial buffer.

| Owner | Limit | Release or refusal |
| --- | --- | --- |
| Hook reader | 1 MiB of raw stdin per invocation | Stop at overflow or the deadline. Emit no raw data. |
| Transport | 16 simultaneous reads, 16 KiB per normalized frame | Close on completion, invalid length, partial timeout or teardown. Refuse excess before creating a task. |
| Ingress | 128 total pending frames, including 8 reserved for closures and recovery | Release on reduction or refusal. Return busy when the applicable slots fill. Do not retry in a loop. |
| Registry | 64 session rows, one destination per row | Evict the oldest terminal row without outstanding work. Otherwise reject a new session. |
| Registry | 128 live requests and 128 live branch records globally | Release only matching work, explicit clear or shutdown. On overflow signal overload and require reconciliation. |
| Registry | 512 recent event IDs and 512 closed request markers separately | Rotate recent IDs. Expire closure markers only at a safe boundary or after invalidating the affected generation. |
| System | One observer per enabled event source and one visible panel | Cancel on disable or teardown. Drop expanded content on dismissal, lock or disconnect. |
| Interaction | One deadline per pending interaction or in-flight operation | Cancel on exit or completion. A deadline cannot renew itself. |

Keep current metadata in memory. After restart, display only fresh observations or an explicit snapshot. Never scan history. If the app misses an event, report uncertainty instead of fetching on an interval. See [device thresholds](performance.md) and [integration policy](integrations.md).
