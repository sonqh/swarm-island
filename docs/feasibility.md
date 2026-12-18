# M0 · Prove the route to a real session

Test Claude Code CLI and Codex CLI on the same Mac before freezing an event schema. The first question is whether one explicit action can return a developer to a unique live pane. This plan contains no measurements.

## Prepare the trial

1. Use macOS 27 on Apple silicon, an isolated project and two disposable worktrees with identical final directory names.
2. Record the OS, terminal, tmux, provider versions, permission mode and relevant configuration. Keep original configuration private.
3. Start one session of each CLI in a separate pane. Bind each session to a distinct local handle through a trusted registration step.
4. Preview the exact hook configuration. Enable only lifecycle and attention signals. Keep existing hooks and honor managed restrictions.
5. Capture only the fields in the [allowlist](architecture.md). Build synthetic fixtures from the shape. Never save a raw transcript.

## Exercise both providers

| Trial | Record for each version | Required result |
| --- | --- | --- |
| Submit, wait, answer in the original tool and end a turn | Event names, optional IDs, source and time of receipt | Document which state the source can prove. Never infer that a turn end ends a session. |
| Trigger two independent questions or a child agent | Correlation fields and missing fields | Keep separate IDs where possible. Fall back to a session signal when absent. |
| Open a session after the observer starts, then start the observer during another session | Event coverage and user requested recovery | Distinguish a missing start from a genuine provider reset. |
| Select a pane, rename its window and finish the other turn | Binding generation and actual focus | Reach only the exact selected pane. Record the time to focus. |
| Restart the tmux server or introduce a second client | Old handle and expected refusal | Refuse a stale or ambiguous route. Display instructions. |
| Disable the listener and interrupt a turn | Helper exits and provider behavior | No retry, synthetic keystroke, decision or stuck CLI. |
| Repeat setup, edit an unrelated setting and uninstall | Redacted config diff and exit status | No duplicate hook. Preserve the user's edit. |

If a provider cannot trigger a case, record the gap and test a synthetic equivalent separately. Keep the unsupported capability off. Never count synthetic input as a successful live case.

## Exit decision

Produce a redacted matrix in `docs/verification/001-providers.md` with one row per provider, version and trial. Record fields present, order guarantees, available actions, outcome, missing evidence and rollback result. Link the fixture digest and reproduction instructions.

Require at least one live attention signal from each CLI. Demonstrate an exact return for each supported route and a refusal for a stale or ambiguous route. A missing route requires a recorded scope decision before work continues. A version without a provider request ID with a documented scope supports observation only.

The future probe must fail on missing rows or a wrong target. Remove the temporary registration and restore the original hooks. Review the proposed [wire format](../openspec/changes/001-resident-sessions/design.md) against both traces before M1.
