# Product and interaction

A developer has two terminals open on different branches. One session needs an answer. TurnPerch displays the waiting count. The developer opens the list, identifies the project and returns to the right terminal. A quiet period produces no visible movement or background refresh.

## First release

| Surface | Entry | Content | Exit |
| --- | --- | --- | --- |
| Ambient | Session summary changes | Static symbol and count. Give VoiceOver a text label. | Hide the count when the queue clears. |
| Peek | Pointer enters the active region and dwells for 180 ms | Counts by state. Keep the current app active. | Cancel on exit, Escape or display change. |
| Expanded | Click or keyboard shortcut | Rows grouped by workspace. Display provider, optional project alias, state and action. | Escape restores focus. An explicit action opens the selected target. |
| Menu bar | User selects a menu item | Use the same list on a display without a camera cutout. | Close on selection or dismissal. |

One active panel serves the selected display. Use the native menu bar if geometry is unknown. Respect the camera cutout, screen edges, auto hidden menu bar, multiple Spaces, display removal and full screen apps.

Place compact content beside the camera. Keep cursor hit testing stable at the top pixel. Recompute on events. Leave a full screen workspace clear unless the user invokes the list.

Use the native system font, SF Symbols and standard control sizes. Reserve system glass for controls and panel chrome. Provide an opaque background with Reduce Transparency and instant changes with Reduce Motion. Status uses both text and shape.

Preserve selection by session ID. Freeze order while the user navigates. A new arrival updates the count without moving the target under the pointer.

## Attention and privacy

Order pending requests by oldest wait, then by stable key. Display running sessions next, followed by unresolved failures and recent completions. Combine counts across workspaces without combining identities. Provide arrow navigation, Return to open, Escape to close and a configurable shortcut.

In Focus or Meeting mode suppress automatic presentation. Offer a local privacy toggle for shared displays. On lock, clear visible details and cancel interaction. Unlock starts collapsed.

Only explicit actions can reveal a workspace alias. The ambient view never displays prompts, commands, paths, branch names or session IDs. A user can clear all session data immediately. The first release needs no account, cloud model or network connection.

## Delivery order

1. **001** proves the resident session path with synthetic events, a native panel and an instrumented Mac run.
2. **002** connects one real provider at a time through opt in hooks. Display the configuration diff, preserve user edits, support rollback and advertise verified capabilities by provider version.
3. **003** adds replies and approval for providers with explicit request APIs. Bind the decision to provider, workspace, session, turn and request. Consume a decision once. Invalidate on timeout, disconnect or turn change. On uncertainty use the provider's normal prompt. Never infer consent.
4. **Later** evaluate media, battery, calendar, temporary file staging and usage on demand. Each feature must prove its idle cost and release behavior before it can ship. A capability that requires a polling loop needs a different design.
