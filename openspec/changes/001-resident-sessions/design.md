# Observe two providers and return to the selected task

## Context

A hook may deliver a partial observation. A connected source can provide stronger evidence. Test desktop hosts without Terminal in [M0](../../../docs/feasibility.md). Test both CLIs with and without tmux. Keep the contract provisional until the live trials support it.

## Decisions

- D1 Follow ADR-001. Keep one actor for state. Reduce each event without suspension. Use a bounded queue before dispatch.
- D2 Follow ADR-002. Register destinations separately. A matching UID, hook or transport response cannot authorize control.
- D3 Follow ADR-003. Distinguish observed signals from confirmed requests. Require only evidence the adapter can supply.
- D4 Publish only changed values to MainActor. Test core transitions with a fake clock and profile the Release build separately.
- D5 Follow [ADR-004](../../../decisions/ADR-004-desktop-and-terminal.md). Derive one list from the session actor. Keep the sample separate from the live registry. Discard sample data on exit.

## Destination and source

Use the [typed destinations](../../../docs/architecture.md#one-activity-list). Offer an exact route only with a trusted lifetime and current grant. Keep focus on refusal. A user can select an independently verified app action separately. A possible wait never becomes a confirmed request through navigation.

Keep hook input on the hint socket. An approved adapter submits trusted facts through its private handle, independent of the 16 hook reads. Test simultaneous saturation and stale generations. Keep the transport, queue and registry limits independent.

## Proposed wire contract

Read one unsigned four byte big endian length followed by one UTF8 JSON object. Limit the object to 16384 bytes and each identifier to 128 UTF8 bytes. Reject unknown versions, invalid encoding, missing required fields and additional frames. Reject excess length before allocating the body. Discard unknown optional fields.

A private Unix socket lives in a directory with mode 0700. Require mode 0600 on the socket and match the peer UID to the current user. Avoid links. Apply one deadline of 250 ms from helper entry, including stdin, connection, write and receipt. Close partial input at the deadline. No background retry.

Use the [two admission steps](../../../docs/architecture.md#trust-and-admission) for transport and queue capacity. The proposed receiver deadline is 250 ms from socket acceptance. On timeout, cancel I/O even without a header.

Reuse the slot only after its owner finishes cleanup. Include the receipt write. Partial progress never resets either deadline. This limit never extends the helper deadline.

A version 1 hook frame requires `version`, `provider`, `instance`, `session` and `kind`. Include `workspace` if the instance does not guarantee unique session IDs. Use configured opaque tokens. Reject an ambiguous scope. A minimal signal can look like this.

```json
{
  "version": 1,
  "provider": "fixture",
  "instance": "local-a",
  "workspace": "w1",
  "session": "s1",
  "kind": "needsInput"
}
```

Optional fields are `turn`, `agent`, `parentAgent`, `promptID`, `epoch`, `sequence`, `eventID` and `request`. With consent, a hook can also send `excerpt`, `excerptCut`, `command` and `commandTooLong` under [ADR-005](../../../decisions/ADR-005-assistant-excerpt.md). Never send the user's prompt. If present, a sequence must be a positive integer in a documented scope. A hook cannot declare itself authoritative.

The receiver assigns origin, generation and receipt time. Source capabilities determine whether any field has ordering or correlation semantics. Ignore untrusted claims of authority. An exact request needs a trusted request ID within a known generation. Only a trusted mapping can close one.

The table describes normalized events across channels. A hook can supply a hint only. Reject attempts to register a destination or claim a trusted channel through a payload. Never use a hook claim to retire confirmed work or consume reserved capacity.

| Normalized kind | Effect |
| --- | --- |
| `start` | Establish a known turn or branch. Preserve unrelated work. |
| `needsInput` or `needsApproval` | Add a signal or a confirmed request. Repeated hints never multiply a request. |
| `resume` or `resolved` | Close only the matching request with sufficient evidence. |
| `completed`, `failed` or `interrupted` | End the identified turn or branch. Do not end another turn or the whole session. |
| `sessionEnded` | Retire matching state only when the source proves the session ended. |

The helper receives `accepted`, `duplicate`, `invalid` or `busy`. Acceptance means local admission only. A lost receipt leaves admission uncertain. An orderly EOF releases just the helper connection. See [ordering and recovery](../../../docs/architecture.md) for stream loss, gaps and capacity limits.

## Integration

Test an explicit return and each [refusal case](../../../docs/feasibility.md) per supported exact binding. Recheck the session lifetime even if the pane survives. Replay unordered events, overlapping child requests and incomplete snapshots. Run the desktop journey without Terminal, then the keyboard journey with two worktrees and an external display. Then compare the five [device configurations](../../../docs/performance.md).

## Risks / Trade-offs

When identity is uncertain, the user must finish navigation manually. A bounded queue may return busy. Surface uncertainty and preserve accepted waits. Disable a faulty adapter and restore only its owned configuration. Never switch to polling. Stop before M1 if the [provider matrix](../../../docs/integrations.md) contradicts this proposal.
