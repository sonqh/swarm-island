# ADR-004 One activity list across desktop and terminal

Status: proposed. Date: 2026-12-19. Revised: 2026-12-22.

One person runs an assistant in a desktop app. Another person runs five in terminal tabs. Both need to know where a click leads.

## Decision

Use one list for both. Each row offers the best route that the app can prove: an exact terminal tab or tmux pane, the app alone, or instructions. The button names what the click does. A failed route never turns into a weaker one by itself.

The route comes from the process that sent the event, as macOS reports it. The hook text never selects a target. The owner accepted this rule on 2026-12-22.

A separate expert mode would repeat state, tests and setup. A required tmux would exclude most people.

## Consequences

Terminal, iTerm2 and tmux can get an exact route. Other terminals and editors get the app alone until someone adds a tested way. Selection of a tab needs the Automation permission, and macOS asks at the first click.

Accept this record after the trial, if the exact tab opens in Terminal.
