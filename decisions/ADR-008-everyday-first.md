# ADR-008 Build everyday features first on one state owner

Status: proposed. Date: 2026-12-22. The owner decided the order in point 1. Points 2 and 3 need the approval of the plan for change 003.

The first plan started with the assistant work. That part has the most unknowns: hooks, terminals, processes and two tools that change every week. The owner decided on 2026-12-22 to build the other parts first and the assistant work last.

## Decision

1. The first release grows in this order: shell, everyday features, music, signed download, assistants. Each step is one change and works without the next one.
2. One store on the main actor owns all visible state. One pure reducer changes it. One deadline drives all timed work. A feature adds a value type and a reducer file, not a second store.
3. Slow work runs outside the main actor: the calendar, the adapter process, files and the hook socket. It sends finished values to the store.

The earlier plan had a separate actor for the task registry. A person with several tasks makes a few events per second, and the socket already limits the input. A second owner would add a copy of the state and a race between the two.

## Consequences

The app is useful to people without an AI tool. Problems with the panel, the focus or the idle budget show up before the assistant work depends on them. The assistant users wait longer.

Each change has its own approval of the plan. The approval of 2026-12-20 was for an earlier version of change 007, so it does not start the new one.

Review the single store if a trace shows a reducer call above 2 ms on the main thread.
