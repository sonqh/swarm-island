# Verification record

Copy this file to the path in the `Verify` command of your task. Replace each value and add one row per key.

- Commit: Pending
- macOS: Pending
- Date: Pending
- Mac: model, memory, displays, power source
- Build: Release or Debug, signature

| Key | Steps | Observation | Result |
| --- | --- | --- | --- |
| `example-key` | What you did, in order | What you saw, with the value and the unit | Pending |

`Result` is one of these words: `Pass`, `Fail`, `Pending` or `Not supported`. `node scripts/check-record.mjs` reads this column and the first three lines above.

Write `Pass` only for a check that you did on this commit. Write the measured value next to its limit. For a failure, name the task that must fix it. Leave out names, session IDs, private paths and the text of a prompt or an answer.

## Open points

State what you could not check and why.
