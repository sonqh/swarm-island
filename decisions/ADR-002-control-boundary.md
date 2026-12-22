# ADR-002 Separate observation from control

Status: proposed. Date: 2026-12-17. Revised: 2026-12-18.

A hook can indicate a possible wait even when the user already answered elsewhere. SwarmIsland leaves every decision with the provider in the first release. Reject any design that treats a socket receipt, a matching UID or a notification as permission.

A user may navigate to a unique, trusted target. If it cannot be resolved, keep focus and provide instructions. Never send synthetic input.

## Conditions for a future control

1. Require a live channel with a verified capability and enough trusted detail to decide. Otherwise direct the user to the original UI.
2. On explicit choice, recheck the session, channel generation, turn, request, scope, lock state and expiry.
3. Atomically claim the pending request for one send. A second click cannot send another answer.
4. On a competing answer, expiry, disconnect or turn change, invalidate the old action. A lost acknowledgement leaves the result unknown. Never retry automatically.
5. Accept closure only from the authoritative source. Track any tool outcome separately.

Revisit this before the interaction step of the [roadmap](../docs/roadmap.md), with a channel fixture and a privacy review for any temporary command or diff preview. Keeping a helper alive while the user decides would violate its deadline. Use a separate channel or retain native prompts.
