# Architecture

SwarmIsland is one native Mac app with one small helper for hooks and one adapter process for music. SwiftUI draws the content. AppKit owns the panel, the menu bar entry and the keyboard. This page explains the parts that every change shares. The `design.md` of each [change](../openspec/changes/) has the exact types and rules.

## Targets

| Target | Contains | May import |
| --- | --- | --- |
| `SwarmIslandCore` | Values, reducers, order rules, layout numbers. No clock, no file, no AppKit. | Foundation, CoreGraphics |
| `SwarmIslandSystem` | One adapter per macOS feature: time, displays, lock, shortcut, calendar, files, music | Core and Apple frameworks |
| `SwarmIslandAgents` | Hook frames, the socket, provider processes, setup of hook settings | Core, Foundation, Darwin, Security |
| `SwarmIslandApp` | The store, the panel, the views, Settings | All of them |
| `SwarmIslandHook` | The helper that a hook starts | Agents |

A view never imports System or Agents. Core never imports another target.

## One loop

```mermaid
flowchart LR
    M[macOS adapter] -- event --> S[Store on the main actor]
    U[Click or key] -- event --> S
    S --> R[Pure reducer]
    R -- new state --> V[Views and panel]
    R -- effects --> M
    R -- earliest date --> D[One deadline]
    D -- event --> S
```

1. An adapter turns a callback of macOS into one event value and sends it to the store.
2. The reducer gets the state, the event and the present time. It first settles everything that is due, then applies the event. It returns effects as values.
3. The store publishes the state only if it changed, runs the effects and sets the deadline for the next due date.
4. Views read the state and send events. They hold no copy of it.

The deadline covers the hover time, messages, the focus timer, meetings and retries. It is the only timer of the app itself. An adapter may limit one running operation, for example a stalled connection. [ADR-008](../decisions/ADR-008-everyday-first.md) gives the reasons.

## Rules for each resource

| Resource | Owner | Limit | Released by |
| --- | --- | --- | --- |
| Deadline | Store | 1 | The event that replaces or cancels it |
| Observers of macOS | `SystemEvents` and each adapter | 1 per source | `stop()`, a switched off feature, quit |
| Panel | App | 1 on one display | Quit |
| Menu bar entry | `MenuBarItem` | 1 | Quit |
| Shortcut | `Shortcut` | 1 | A change of the choice, quit |
| Settings window | `SettingsWindow` | 1 | Quit |
| Observer of the active app | `SettingsWindow` | 1, only while the window is open | The window closes |
| Meetings | `CalendarReader` | 50, today and tomorrow | Lost access, a new read |
| Shelf | Store | 4 references in memory | Remove, quit |
| Adapter process | `MediaAdapter` | 1, plus 1 for a click | Feature off, lock, quit |
| Hook connections | `HookServer` | 16, 250 ms each, 16 KiB per frame | End of the exchange or the deadline |
| Waiting frames | `HookServer` | 128 | Reduction. A full queue answers `busy`. |
| Tasks and requests | Store | 64 tasks, 128 requests | The next event, disconnect, quit |
| Provider text | Store | 1536 bytes per task, 4096 bytes per command | The next event, disconnect, quit |

A new resource needs a row here, a limit and a test that releases it.

## Trust

- An event from outside is a report. It can never approve, answer, type, run a command or choose a target.
- The app takes facts about a provider process from macOS and not from the frame. [ADR-003](../decisions/ADR-003-source-evidence.md) defines the levels.
- A route is checked again after the click. If the check fails, the focus stays where it is.
- Only preferences and the hook consent are on disk. Titles, file names, questions, commands and results stay in memory and out of logs.
- The app opens a network connection only for Check for Updates.

## Failure

A feature that fails goes away or explains itself. It never blocks another one. Without calendar access there are no meetings. Without the adapter there is no music line. Without the socket the assistants have no events, and the tools work as before.

After a restart the app starts empty and reads the calendar and the player again. It does not search for past events.
