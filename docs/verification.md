# Verification

## Plan review

Run the README checks. Inspect the diff and open every linked scenario for the changed behavior. The structure check covers links and format. Task verification and device results are separate evidence.

## Before M1

Follow [M0](feasibility.md). Record missing provider coverage and review the wire proposal before freezing it. Planned test commands in [the tasks](../openspec/changes/001-resident-sessions/tasks.md) will become available with the corresponding work. Application tests remain pending.

Check the planned matrix against a complete fixture first. Remove one CLI signal, replace one exact return with app activation, omit a refusal and leave a hook behind in separate copies. Also try a wrong keyboard recipient, a duplicate row, an unsupported route marked successful and a missing cost sample. Each copy must fail. Synthetic checks test the checker only.

## Transport checks for M1

1. Fill 120 ordinary slots. Use a peer with the same UID as the app. Send a false closure for a pending request through the hook socket. Check that it cannot close the request, register a target or take a reserved slot.
2. Admit eight trusted closures or recovery events. Refuse the next trusted closure at 128. Check the rejection and uncertainty state before draining the queue.
3. Hold 16 partial reads open. Refuse the next connection before creating a task. Repeat with a silent peer, a partial header and a stalled body.
4. Trigger timeout, explicit cancellation and teardown in separate runs. Check that descriptors, buffers, read tasks and deadlines return to baseline. Reuse each slot and deliver a late callback from the prior generation.
5. Hold the same 16 reads while 120 ordinary frames wait. Pause reduction. Race nine trusted closures from an approved adapter. Require eight admissions and one explicit refusal. Preserve all admitted work and revoke affected actions even while full. Drain and reconcile against an independent list of requests.
6. Reuse a valid event ID and sequence through the hook socket before the real adapter sends the event. Reject stale adapter handles after revocation. The authentic event must still apply once.
7. Stall the receiver at header, body and receipt write. Send a byte just before expiry. Check cancellation at 250 ms from acceptance with a fake clock. Check actual release and late callbacks separately. A lost receipt must leave an admitted event intact.
8. Block helper input and then stall the receipt in a separate run. Check exit within 250 ms of entry. Require no retry, model context or provider decision.

## Request replay

Use two independent IDs with one open and one closure each. Replay all 24 permutations of those four messages. The final pending set must always be empty. For the six orders where each open precedes its closure, compare each intermediate set with an independent oracle.

Replay a closure before its open across eviction of more than 512 unrelated event IDs. Repeat with a new generation that reuses the same request ID. The new request must remain valid. Test hooks without IDs separately. They can produce a hint but cannot increase the count of requests with known IDs.

## Implementation

Start with a failing example and a fixed input. Check that the first failure reflects the intended rule. Implement one transition and rerun it. Use Swift Testing for parameterized pure tests. Check that the filtered command ran at least one test and that the expected case names appear. Treat a zero test run as missing evidence. [`scripts/test.sh`](development.md#build-and-test) fails in that case.

Keep an independent table of expected states. Replay permutations with a recorded seed and retain the shortest failure. Test the real socket with a temporary directory. Use XCTest and native accessibility queries for keyboard focus and the visible panel.

For a changed resource owner, test enable, duplicate enable, disable, reenable, lock and quit. Advance a fake clock for 30 minutes with no events. The test fails on a recurring timer, system query, helper start or extra render request. Inspect real Mac traces separately because the fake clock cannot observe framework work.

## Daily use trials

For M3, record peak footprint separately for one, two and three active sessions. Omit the result for two sessions from a copy of a complete report. The release checker must reject the copy and identify the missing workload.

Recruit at least ten people who use a supported desktop app without Terminal. Record prior experience, the host version and each attempt under a local alias. Start with the provider installed and signed in. Do not coach participants. Keep incomplete attempts in the denominator.

1. From the first setup screen, connect one supported host and reach the connection check. At least 90 percent must succeed within 60 seconds unaided. Require a GUI path for every supported desktop version. No completed path may require a shell, config edit or broad system permission.
2. Present a request with provider evidence and a possible wait using labeled fixtures. Ask which needs an answer and what the primary action opens. At least 90 percent must identify both states and destinations correctly without help. Require zero unintended decisions and zero duplicate alerts for repeated hints.
3. Have each participant disconnect and check the settings again. Require zero changes outside owned entries and zero remaining subscriptions. Keep a failed removal visible.
4. Separately test plain terminal users and tmux users with the [paired navigation trial](performance.md#navigation-trial). For the oldest supported wait require at most two clicks, or the shortcut and Return. Include keyboard only use, VoiceOver, increased text size, reduced effects, a screen without a notch and lock during selection.

Report the three groups separately. A demo, instructions or an unsupported host cannot substitute for a live desktop setup. Keep the desktop claim pending if no host qualifies. One group cannot offset another group's failure.

## Delivery

Every task has a narrow command. At integration run the full Swift suite, start a signed development build, exercise the visible journey and collect the [device measurements](performance.md). Include output counts, thresholds, measured values and any skipped checks in the PR. An unavailable Mac leaves the release decision open. A repeatable regression becomes a test or a tighter contract.

Before parallel work, agree on event schemas and module ownership. Run independent tasks in isolated worktrees. Land a shared contract before its consumers. Keep a single author for task closure and integration evidence. A reviewer should reproduce one failure from the recorded command without reading the original conversation.
