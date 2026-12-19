# Verification

## Plan review

Run the README checks. Inspect the diff and open every linked scenario for the changed behavior. The structure check covers links and format. Task verification and device results are separate evidence.

## Before M1

Follow [M0](feasibility.md). Record missing provider coverage and review the wire proposal before freezing it. Planned test commands in [the tasks](../openspec/changes/001-resident-sessions/tasks.md) will become available with the corresponding work. Application tests remain pending.

## Transport checks for M1

1. Fill 120 ordinary slots. Use a peer with the same UID as the app. Send a false closure for a pending request through the hook socket. Check that it cannot close the request, register a target or take a reserved slot.
2. Admit eight trusted closures or recovery events. Refuse the next trusted closure at 128. Check the rejection and uncertainty state before draining the queue.
3. Hold 16 partial reads open. Refuse the next connection before creating a task. Repeat with a silent peer, a partial header and a stalled body.
4. Trigger timeout, explicit cancellation and teardown in separate runs. Check that descriptors, buffers, read tasks and deadlines return to baseline. Reuse each slot and deliver a late callback from the prior generation.
5. Block helper input and then stall the receipt in a separate run. Check exit within 250 ms of entry. Require no retry, model context or provider decision.

## Request replay

Use two independent IDs with one open and one closure each. Replay all 24 permutations of those four messages. The final pending set must always be empty. For the six orders where each open precedes its closure, compare each intermediate set with an independent oracle.

Replay a closure before its open across eviction of more than 512 unrelated event IDs. Repeat with a new generation that reuses the same request ID. The new request must remain valid. Test hooks without IDs separately. They can produce a hint but cannot increase the count of requests with known IDs.

## Implementation

Start with a failing example and a fixed input. Check that the first failure reflects the intended rule. Implement one transition and rerun it. Use Swift Testing for parameterized pure tests. Check that the filtered command ran at least one test and that the expected case names appear. Treat a zero test run as missing evidence.

Keep an independent table of expected states. Replay permutations with a recorded seed and retain the shortest failure. Test the real socket with a temporary directory. Use XCTest and native accessibility queries for keyboard focus and the visible panel.

For a changed resource owner, test enable, duplicate enable, disable, reenable, lock and quit. Advance a fake clock for 30 minutes with no events. The test fails on a recurring timer, system query, helper start or extra render request. Inspect real Mac traces separately because the fake clock cannot observe framework work.

## Delivery

Every task has a narrow command. At integration run the full Swift suite, start a signed development build, exercise the visible journey and collect the [device measurements](performance.md). Include output counts, thresholds, measured values and any skipped checks in the PR. An unavailable Mac leaves the release decision open. A repeatable regression becomes a test or a tighter contract.

Before parallel work, agree on event schemas and module ownership. Run independent tasks in isolated worktrees. Land a shared contract before its consumers. Keep a single author for task closure and integration evidence. A reviewer should reproduce one failure from the recorded command without reading the original conversation.
