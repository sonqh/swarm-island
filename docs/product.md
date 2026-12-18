# Find the session that needs you

A developer runs Claude Code and Codex in two worktrees with the same directory name. A child agent asks for input. The developer opens SwarmIsland and selects the waiting session. The other agent finishes. Return must still open the selected pane.

The first release targets macOS 27 on Apple silicon. It will work without an account for SwarmIsland, a cloud service or a local model. The coding tools retain their own requirements.

## What the developer sees

| Surface | Trigger | Content | Exit |
| --- | --- | --- | --- |
| Ambient | The visible summary changes | A static symbol and count of sessions needing attention. Give VoiceOver a label with the unit. | Hide the count when no session needs attention. |
| Peek | The pointer stays in the target for 180 ms | Counts by state. Keep focus in the current app. | Cancel on pointer exit, Escape or a display change. |
| Expanded | A click or configurable shortcut | Workspace groups, provider, optional alias, state and available action. | Escape restores prior focus. Return requests navigation. |
| Menu bar | The user selects the menu item | The same list and keyboard behavior on every display. | Close after navigation or dismissal. |

One session with two confirmed questions contributes one to the ambient count. In the list, label that row “2 requests”. For an unconfirmed signal, say “May need you”. Never add a second request based on a reminder. A disconnected source gets a “Last seen” label and no live action.

Within each workspace, order confirmed waits by the oldest open request. Use the stable session key to break ties. Follow with possible waits, unknown rows, running sessions, unresolved failures and recent completions. Order groups by their first row. The shortcut selects the oldest confirmed wait across groups, then the oldest possible wait.

Freeze order during keyboard or pointer navigation. Update counts in place. If the selected row disappears, clear the selection and require a new choice. Never move Return to a neighbor.

## macOS behavior

Use one panel for the selected screen. Respect the camera housing, screen edges, hidden menu bar, multiple Spaces and full screen apps. Keep the top pixel stable. Recompute placement only on relevant events. If geometry is uncertain, use the menu bar. Keep full screen work clear until the user opens the list.

Use the system font, SF Symbols and standard control sizes. Keep glass effects on controls and panel chrome. Provide opaque surfaces with Reduce Transparency and immediate transitions with Reduce Motion. Pair symbols with text. Support arrows, Escape, Return and VoiceOver.

Keep prompts, commands, paths, branch names and raw IDs out of the panel. Reveal a configured alias only on explicit interaction. A local meeting or privacy switch hides aliases and suppresses interruptions. Respect Focus where the system exposes it. Never probe other apps to infer a meeting.

Lock clears visible details and pending interaction. Unlock returns collapsed. The user can clear session data or disconnect a provider. An observation cannot approve a tool.

## How we decide to ship

Compare time to the correct pane against the native tools. Count missed requests, false alerts, ambiguous destinations and unwanted focus changes. The [device and navigation protocol](performance.md) defines the trials. Keep the simpler workflow if SwarmIsland cannot improve it safely.

The [roadmap](roadmap.md) describes future replies and handoffs. Media, calendar, battery, file staging and usage widgets remain outside the agent workflow.
