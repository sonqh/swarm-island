# Roadmap

Each step is one change in `openspec/changes/`. The step works alone, and the owner approves its plan before work starts. The plans for 003 to 011 are approved. `spec-ctx next` offers the changes in the order of their numbers. [Parallel work](parallel.md) says which tasks of 005 and 007 can run together.

## First release

| Step | The user can | It is done when |
| --- | --- | --- |
| [003 App shell](../openspec/changes/archive/2026-12-22-003-app-shell/proposal.md) | Open and close a quiet island, with the keyboard or the pointer | Typing returns to the previous app and 30 idle minutes stay in budget |
| [004 Everyday](../openspec/changes/004-everyday/proposal.md) | Join a meeting, time a focus session, carry files | Each feature passes its check on the Mac with all others on |
| [005 Now playing](../openspec/changes/005-now-playing/proposal.md) | Pause YouTube in Edge or Chrome from Home | Ten of ten pauses work in both browsers |
| [006 Direct release](../openspec/changes/006-direct-release/proposal.md) | Download a signed app from GitHub. The parts 008 to 011 are built, and the rest needs the owner's Mac | A second Mac opens it without a warning, and the owner used it for five workdays |
| [007 Assistants](../openspec/changes/007-assistants/proposal.md) | See which task needs an answer and open its tab | Five workdays without a missed request or a wrong tab |

The assistant work is last, because it has the most unknowns and the other parts are useful without it. [ADR-008](../decisions/ADR-008-everyday-first.md) records this choice.

Two things can run earlier, because they need only the owner's Mac: the music trial (005/1.1) and the assistant trial (007/1.2). An early result can change a plan before it costs work.

If the paid Apple account is not ready, leave the tasks 006/2.1 and 006/2.3 open and start 007. Name the change in that case: `npx -y spec-ctx@0.8.0 next --change 007-assistants --json`.

## Later

These steps have no plan yet. Each one needs a proposal, a decision about permissions, a budget and failure tests.

| Step | Idea | Condition |
| --- | --- | --- |
| More sources | Copilot CLI, filters for each project, App Intents | 007 is in daily use |
| Interaction | Answer one live request through an official channel of the provider | [ADR-002](../decisions/ADR-002-control-boundary.md) and a tested channel |
| Coordination | Give a fixed revision from one agent to another for review | Interaction works |
| System Live Activities | Let macOS draw the closed island | A trial starts one from a background event on macOS 27.3 |
| [090 Mac App Store](../openspec/changes/090-mac-app-store/proposal.md) | Install from the store | Deferred by the owner on 2026-12-22 |

## When to stop

- If the island takes the keyboard without a click, fix that before anything else.
- If a feature breaks the idle budget, switch it off by default until a new measurement passes.
- If Pause does not work in Edge or Chrome, ask the owner before more music work.
- If hooks slow the tools down, use fewer events and measure again.
- If the app cannot find the right tab, keep "How to find it" as the only action.
