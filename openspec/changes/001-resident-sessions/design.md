# Deliver one observable session path

## Context

A Mac may stay awake for hours while the developer reads or attends a meeting. The first release must prove it can go idle and still identify the next request on arrival. Exercise the wire format with two synthetic producers. Keep fixture mode explicit and separate from any future provider installation.

## Decisions

- D1 Follow ADR-001. A single Swift actor owns the registry. Feed it typed events and release every observer with its owner.
- D2 Follow ADR-002. A synthetic helper sends one observation to a local endpoint. A session opener resolves explicit selections. It never executes a payload.
- D3 Follow ADR-001. Compute a compact display value before crossing to the main actor. Create one panel for the active display and release expanded content at dismissal.
- D4 Follow ADR-001. Use a fake clock and counting adapters for deterministic tests. Run a separate Release trace on the target hardware.

## Wire contract

Use a four byte unsigned big endian length followed by one UTF8 JSON object. Max payload is 16384 bytes. Reject a second frame, invalid text, unknown versions, absent required fields and identifiers over 128 UTF8 bytes. Require a positive integer sequence. Require a request token for wait and resume.

Echo only one status code for the sender. A transport receipt records local ingestion. Only a later explicit action can open a terminal.

```json
{
  "version": 1,
  "provider": "fixture",
  "workspace": "demo",
  "session": "one",
  "epoch": "a",
  "turn": "t1",
  "eventID": "e2",
  "sequence": 2,
  "kind": "needsInput",
  "request": "r1"
}
```

Start a synthetic epoch at sequence 1 with `start`. Use `needsInput`, `needsApproval`, `resume`, `completed`, `failed` and `interrupted` for the following events. Start the next turn explicitly. Scope event IDs to the session epoch. A missing sequence triggers unknown. A new authoritative start replaces the old epoch and invalidates its controls.

Transport replies are `accepted`, `duplicate`, `invalid` or `busy`. A dropped transport gives the helper no receipt. Never translate a receipt into an approval.

## Integration

Read the [target map](../../../docs/architecture.md) and the [device protocol](../../../docs/performance.md). The first tests link counts to the state of the reducer. The final journey starts two sessions, waits on both, resumes the first and returns to the second by keyboard. Reproduce with the app locked, on an external display and with accessibility settings enabled.

## Risks / Trade-offs

The bounded registry may reject a new start. Display an overload indicator and allow the user to clear terminal rows. A disconnected provider can leave status unknown. Expose a manual recovery action when a future adapter can provide an authoritative snapshot. A polling fallback would violate ADR-001. The release evidence needs an actual Mac.
