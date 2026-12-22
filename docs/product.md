# Find the session that needs you

You are writing a report while an assistant works on two tasks. One may need your answer. You should be able to tell which task to inspect, how certain the alert is and where the next click will take you.

A developer can have the same problem with two worktrees named alike. If one agent finishes while you select the other, Return must still follow your selection.

The first release targets macOS 27 on Apple silicon. It will work without an account for SwarmIsland, a cloud service or a local model. The coding tools retain their own requirements.

## First use

Offer “Try a sample”, “Connect an app” and “Later”. The sample uses local examples marked “Sample”. Leaving it clears all sample rows. It cannot open real work or request access.

For a supported desktop version, use the Mac interface throughout. Pick one app and scope. Explain what it can report, what stays private, what changes and how to undo it. Offer the exact settings diff before confirmation.

Finish with a connection result and a visible Disconnect action. Distinguish “Connected, waiting for activity” from “Needs setup”. Never fabricate a live event.

If support is missing, explain the limit and offer the sample or instructions. Never require Terminal, tmux, a settings file edit, Full Disk Access, Accessibility control or screen capture for the standard path. A CLI route cannot qualify the desktop experience.

## One list for everyone

Use the provider name, an optional local task alias, a plain status and one action. For example, “Codex · Report · May need you · Open Codex”. Use “Open conversation” only for a thread with a trusted binding. “Open Codex” promises the app alone. If the destination is uncertain, offer “How to find it”. Keep the decision in the original tool.

Group child work under its parent when the source proves the relationship. Details can reveal the workspace alias, source, last known state and why a route is unavailable. Terminal and tmux controls appear only for configured bindings. Changing detail level never changes permissions, subscriptions or what counts as a wait.

## What appears on screen

| Surface | Trigger | Content | Exit |
| --- | --- | --- | --- |
| Dormant | No work | Keep the menu bar entry available. | A new activity arrives. |
| Compact | Work continues | A static symbol and count of sessions needing attention. Give VoiceOver a label with the unit. | Hide the count when no session needs attention. |
| Attention | A wait appears | Update the static count in place. Never raise a window or play a sound. | The last wait clears. |
| Peek | The pointer stays in the target for 180 ms | Counts by state. Keep focus in the current app. | Cancel on pointer exit, Escape or a display change. |
| Expanded | A click or configurable shortcut | Workspace groups, provider, optional alias, state and available action. | Escape restores prior focus. Return requests navigation. |
| Menu bar | The user selects the menu item | The same list and keyboard behavior on every display. | Close after navigation or dismissal. |

One session with two confirmed questions contributes one to the ambient count. In the list, label that row “2 requests”. For an unconfirmed signal, say “May need you”. Never add a second request based on a reminder.

A disconnected source gets a “Last seen” label and no live action. Silence alone never proves a stall. Refresh elapsed text only on an event or explicit interaction.

Within each workspace, order confirmed waits by the oldest open request. Use the stable session key to break ties. Follow with possible waits, unknown rows, running sessions, unresolved failures and recent completions. Order groups by their first row. The shortcut selects the oldest confirmed wait across groups, then the oldest possible wait.

Freeze order during keyboard or pointer navigation. Update counts in place. If the selected row disappears, clear the selection and require a new choice. Never move Return to a neighbor.

## macOS behavior

Use one panel for the selected screen. Respect the camera housing, screen edges, hidden menu bar, multiple Spaces and full screen apps. Keep the top pixel stable. Recompute placement only on relevant events. If geometry is uncertain, use the menu bar. Keep full screen work clear until the user opens the list.

Use the system font, SF Symbols and standard control sizes. Keep glass effects on controls and panel chrome. Provide opaque surfaces with Reduce Transparency and immediate transitions with Reduce Motion. Pair symbols with text.

Support arrows, Escape, Return and VoiceOver. Give every control a name and announce the status and action together. Every action must work without hover or color. Keep keyboard focus visible.

With consent, the panel can include the question, the waiting command and the final answer within the limits of [ADR-005](../decisions/ADR-005-assistant-excerpt.md). Keep user prompts, separate path fields, branch names and raw IDs out of the panel. Reveal a configured alias only on explicit interaction. A local meeting or privacy switch hides aliases and this text, and it suppresses interruptions. Respect Focus where the system exposes it. Never probe other apps to infer a meeting.

Lock clears visible details and pending interaction. Unlock returns collapsed. The user can clear session data or disconnect a provider. An observation cannot approve a tool.

## How we decide to ship

Test first use with people who do not use Terminal. Compare time to the correct destination against the native tools for developers with and without tmux. Count missed requests, false alerts, ambiguous destinations and unwanted focus changes. The [device and navigation protocol](performance.md) defines the trials. Keep the simpler workflow if SwarmIsland cannot improve it safely.

The [roadmap](roadmap.md) describes future replies and handoffs. Media, calendar, battery, file staging and usage widgets remain outside the agent workflow.
