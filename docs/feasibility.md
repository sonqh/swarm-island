# M0 · Prove the route to a real session

Determine which hosts can signal a wait and which can return the user to the right task. Test desktop apps and both CLIs separately on the same Mac. Keep the event format provisional. This plan contains no measurements.

The owner approved the plan on 2026-12-20. The live trial still needs approval of the scope below. Cloud checks can assess the plan and replay synthetic fixtures when available. Only live trials on the target Mac can establish provider support or prove focus.

## Scope the run before making changes

Get owner approval for the Mac trial, provider versions, disposable scope, allowed configuration changes and usage budget. Agree on the stop conditions. Do not run a paid turn without explicit approval. Stop on unexpected access, unsafe routing, blocked native prompts or a configuration conflict. Always perform cleanup.

Record the planned hosts, versions, bindings and required positive and negative cases before the first attempt. A missing attempt stays pending. Keep failed routes in the report.

| Lane | Required coverage | What a pass proves |
| --- | --- | --- |
| M0-A | Claude Desktop Code and Codex local. Record Chat, Cowork and cloud separately as out of scope. | For each supported desktop path, test GUI setup, real attention, the labeled action and removal without Terminal. Record unsupported paths with the reason. |
| M0-B | Claude Code CLI and Codex CLI without tmux | Match a real attention signal to a visible native prompt for each CLI. Test a unique tab and two ambiguous tabs. |
| M0-C | Both CLIs on an isolated tmux server | Test live attention, exact return, replacement, restart and ambiguous clients per claimed binding. Never restart the user's server. |

M0 tests provider interfaces with an isolated probe. Use the host's own settings UI and a disposable registration to establish whether graphical setup is feasible. Record any manual step. If the end user would need to edit a file, this path fails the desktop check. The finished SwarmIsland onboarding and timing trials belong to M2 and M3.

## Prepare the trial

1. Use macOS 27 on Apple silicon, an isolated project and two disposable worktrees with identical final directory names.
2. Record the OS, terminal, tmux, provider versions, permission mode and relevant configuration. Keep original configuration private.
3. Record a baseline without the integration. Preview the exact hook changes before the instrumented run. Respect managed restrictions and preserve existing hooks.
4. After consent, enable only lifecycle and attention signals. Use separate tabs for B and separate panes for C. Register each session independently of hook input.
5. Capture only the fields in the [allowlist](architecture.md). Build synthetic fixtures from the shape. Never save a raw transcript.

## Exercise both providers

Use the common checks in each applicable lane. For desktop, open two conversations with similar names. Test the selected conversation, a revoked registration and an unknown ID. Record app activation separately. For plain tabs, replace the session without closing the tab. Require refusal of the old selection.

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

Start each navigation trial from a different window. If the target is ambiguous before navigation, keep focus and display instructions. For an exact return, check the frontmost app, window, active conversation or tab and actual keyboard recipient. In tmux also check the selected client, window and pane.

Use a human observer and a harmless unsent marker in a disposable input field outside any prompt. Remove the marker immediately. Never inject a key or submit a command. If the recipient cannot be established safely, record pending.

Repeat replacement after selection and during dispatch. Record focus before and after each refusal, including the keyboard recipient. Reject transient wrong focus even if a later step restores it. Keep routes off where the host cannot protect the handoff. Count a mismatch as a failure even if the activation call succeeded.

A signal without a request ID remains a possible wait. A user can still select a session with an independent, trusted binding. Never infer a target from a hook. Leave all permission decisions in the provider.

## Exit decision

Produce a redacted matrix in `docs/verification/001-providers.md` with one row per lane, provider, version, binding and trial. Record fields present, order guarantees, available actions, outcome, missing evidence and rollback result. Link the fixture digest and reproduction instructions.

For each row, identify the binding, evidence type, expected result and actual result. Record the number of attempts and the [cost measurements](performance.md#provider-cost). Use local aliases for provider and destination identifiers. Mark unavailable measurements as pending.

1. Require a live attention signal from each CLI. A synthetic event or a session start cannot satisfy this check.
2. Require an exact return and safe refusals for every claimed exact binding. Test app activation against its own label. Include server restart, ambiguous clients and session replacement in a live pane.
3. On success, failure or cancellation, stop the probe and remove its registrations, listener, temporary server and unchanged owned hooks. Preserve concurrent edits. Check for surviving helpers, sockets and grants. Compare the final configuration with the original and any user edits.
4. Keep unsupported capabilities disabled. Require at least one exact route per CLI and one usable desktop path with real attention and GUI setup. If either condition fails, stop for scope review before M1. App activation alone cannot satisfy an exact route.
5. Compare the report to the original plan. Require every applicable measurement. Label an inapplicable metric with its reason. Reject duplicate keys, zero attempts, missing required counters, missing refusals, replay substituted for live evidence, failed cleanup and unexpected focus changes. A documented unsupported case cannot count as a pass. A pending required case blocks exit.

Run the future checker against one deliberately broken copy per failure case. Require a nonzero result naming the failed row. Review the proposed [wire format](../openspec/changes/001-resident-sessions/design.md) against the live traces for both providers before M1.
