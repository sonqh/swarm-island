# M0 · Prove the route to a real session

Test Claude Code CLI and Codex CLI on the same Mac before freezing an event schema. The first question is whether one explicit action can return a developer to a unique live pane. This plan contains no measurements.

M0 awaits owner approval. Cloud checks can assess the plan and replay synthetic fixtures when available. Only live trials on the target Mac can establish provider support or prove focus.

## Prepare the trial

1. Use macOS 27 on Apple silicon, an isolated project and two disposable worktrees with identical final directory names.
2. Record the OS, terminal, tmux, provider versions, permission mode and relevant configuration. Keep original configuration private.
3. Record a baseline without the integration. Preview the exact hook changes before the instrumented run. Respect managed restrictions and preserve existing hooks.
4. After consent, enable only lifecycle and attention signals. Start each CLI in its own pane. Register each session independently of hook input.
5. Capture only the fields in the [allowlist](architecture.md). Build synthetic fixtures from the shape. Never save a raw transcript.

## Exercise both providers

| Trial | Record for each version | Required result |
| --- | --- | --- |
| Submit, wait, answer in the original tool and end a turn | Event names, optional IDs, source and time of receipt | Document which state the source can prove. Never infer that a turn end ends a session. |
| Trigger a native permission prompt or question | Live attention event, visible prompt and any reminder | Require a matching signal from each CLI. A lifecycle event alone fails this check. Answer only in the original tool. |
| Trigger two independent questions or a child agent | Correlation fields and missing fields | Keep separate IDs where possible. Fall back to a session signal when absent. |
| Open a session after the observer starts, then start the observer during another session | Event coverage and user requested recovery | Distinguish a missing start from a genuine provider reset. |
| Select a pane, rename its window and finish the other turn | Binding generation and actual focus | Reach only the exact selected pane. Record the time to focus. |
| Restart the tmux server. In a separate trial, introduce a second matching client. | Old handle and expected refusal | Refuse a stale or ambiguous route. Display instructions. |
| End A and start B in the same shell and pane | Old selection, session generation and focus before and after | Select A from another window. Keep focus unchanged. Reach B only with a fresh registration and an explicit selection. |
| Delay or repeat a signal, then omit a start | Evidence for order, identity and recovery | Preserve unrelated waits. Keep uncertain requests unconfirmed. Record any cases possible only in replay. |
| Disable the listener and interrupt a turn | Helper exits and provider behavior | No retry, synthetic keystroke, decision or stuck CLI. |
| Compare the baseline, absent listener and active listener | Cold and warm startup times, CLI blocking time, CPU, footprint and peak helper count | Match source work. Separate startup from time inside the probe. Explain lost signals and unavailable counters. |
| Repeat setup, edit an unrelated setting and uninstall | Redacted config diff and exit status | No duplicate hook. Preserve the user's edit. |

If a provider cannot trigger a case, record the gap and test a synthetic equivalent separately. Keep the unsupported capability off. Never count synthetic input as a successful live case.

## What counts as a successful return?

Register the provider session and its lifetime separately from the terminal window, tmux server, client, window and pane. Record how the adapter proves that the same session still owns the destination. A [tmux pane ID](https://man.openbsd.org/tmux.1) can outlive the program in the pane.

Start each navigation trial from a different window. If the target is ambiguous before navigation, keep focus and display instructions. After navigation, check the frontmost terminal window and the selected client, window and pane. Count a mismatch as a failure even if the activation call succeeded.

A signal without a request ID remains a possible wait. A user can still select a session with an independent, trusted binding. Never infer a target from a hook. Leave all permission decisions in the provider.

## Exit decision

Produce a redacted matrix in `docs/verification/001-providers.md` with one row per provider, version and trial. Record fields present, order guarantees, available actions, outcome, missing evidence and rollback result. Link the fixture digest and reproduction instructions.

For each row, identify the binding, evidence type, expected result and actual result. Record the number of attempts and the [cost measurements](performance.md#provider-cost). Use local aliases for provider and destination identifiers. Mark unavailable measurements as pending.

1. Require a live attention signal from each CLI. A synthetic event or a session start cannot satisfy this check.
2. Require an exact return and safe refusals for every claimed binding. Include server restart, ambiguous clients and session replacement in a live pane.
3. Remove temporary registrations and owned hooks. Compare the final configuration with the original and any user edits.
4. Record unsupported routes explicitly. Stop for an owner decision before M1 if either provider lacks a proven route.

The future checker must reject missing rows, missing required live evidence, wrong targets, unexpected focus changes and failed cleanup. Review the proposed [wire format](../openspec/changes/001-resident-sessions/design.md) against both traces before M1.
