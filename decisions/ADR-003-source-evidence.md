# ADR-003 Three levels of evidence for a request

Status: proposed. Date: 2026-12-18. Revised: 2026-12-22.

A hook can be late, repeated or missing. Any program of the same user can also send a frame to our socket. If the app treats all of them as doubtful, it says "May need you" even when Claude Code really waits. That text would be true and useless.

## Decision

| Level | Evidence | Text | Allowed |
| --- | --- | --- | --- |
| Possible | A frame from any process of the user | Claude may need you | Show it |
| Reported | macOS shows a running process of the provider above the process that sent the frame | Claude needs you | Show it and open the terminal of that process |
| Confirmed | A live channel with the ID of the request | Reserved | Later, with [ADR-002](ADR-002-control-boundary.md) |

The owner accepted the level "reported" on 2026-12-22. The level comes from macOS and never from the frame. It does not allow an answer or an approval.

Hooks have no event for an answer in the terminal. The next event of the same agent therefore closes the request, and the row shows when it was asked.

## Consequences

A program of the same user can copy a provider process. It could then show a false request and nothing more. The first release has no confirmed request. Snapshots, sequence numbers and stream recovery wait for the first live channel.

Accept this record after the trial, if the process of both providers can be recognized. Otherwise keep the text "may need you" for that provider.
