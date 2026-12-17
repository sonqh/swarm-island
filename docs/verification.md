# Verification

## Plan review

Run the README checks. Inspect the diff and open every linked scenario for the changed behavior. A green structure check confirms the links and format. Task verification and device results are separate evidence.

## Implementation

Start with a failing example and a fixed input. Confirm the first failure reflects the intended rule. Implement one transition and rerun it. Use Swift Testing for parameterized pure tests. Confirm that the filtered command ran at least one test and that the expected case names appear. Treat a zero test run as missing evidence. Keep an independent table of expected states. Replay permutations with a recorded seed and retain the shortest failure. Test the real socket with a temporary directory. Use XCTest and native accessibility queries for keyboard focus and the visible panel.

For a changed resource owner, test enable, duplicate enable, disable, reenable, lock and quit. Advance a fake clock for 30 minutes with no events. The test fails on a recurring timer, system query, helper start or extra render request. Inspect real Mac traces separately because the fake clock cannot observe framework work.

## Delivery

Every task has a narrow command. At integration run the full Swift suite, launch a signed development build, exercise the visible journey and collect the [device measurements](performance.md). Include output counts, thresholds, measured values and any skipped checks in the PR. An unavailable Mac leaves the release decision open. A repeatable regression becomes a test or a tighter contract.

Before parallel work, agree on event schemas and module ownership. Run independent tasks in isolated worktrees. Land a shared contract before its consumers. Keep a single author for task closure and integration evidence. A reviewer should reproduce one failure from the recorded command without reading the original conversation.
