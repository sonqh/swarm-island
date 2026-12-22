# SwarmIsland roadmap

Help people notice a wait and return to their work, whether they use a desktop app or a terminal. Expand permissions only after that workflow works on a MacBook.

The owner approved the plan for [change 001](../openspec/changes/001-resident-sessions/tasks.md) on 2026-12-20. It covers M0 through M3. M0 comes first. Its live trial needs a [separate approval of the scope](feasibility.md#scope-the-run-before-making-changes). Read the [readiness review](readiness.md) first. It names three design problems to solve before M0. The Mac App Store waits in [change 002](../openspec/changes/002-mac-app-store/proposal.md).

| Stage | User outcome | Evidence to proceed |
| --- | --- | --- |
| M0-A · Desktop | Know what each app can report and open. | [Record each host](feasibility.md) independently. Separate local threads, app activation and instructions. Record unsupported surfaces. |
| M0-B · Terminal | Check both CLIs without tmux. | A real attention signal from each CLI, routing evidence and safe refusal on ambiguous windows. |
| M0-C · tmux | Return to an exact live pane when available. | Exercise both CLIs, stale sessions, client ambiguity and server restarts. Require cleanup, cost records, versioned fixtures and contract review across all lanes. |
| M1 · Core runtime | Keep one view of work through late events and disconnects. | Replays, socket tests, pressure tests and a quiet fake clock meet the [contract](architecture.md). |
| M2 · Native experience | Try a sample, connect or disconnect, then open the selected destination. | Test the GUI without Terminal, then keyboard, VoiceOver, optional details, dwell, display loss and actual focus. |
| M3 · Daily use | Keep the app running on battery without slowing normal work. | Meet [resource and navigation targets](performance.md) and the [three user trials](verification.md#daily-use-trials) separately. Demonstrate opt in, removal and recovery. |
| M4 · Extensibility | Choose signals by workspace and use other tools to reach the same queue. | Add Copilot CLI without provider logic in views. Test CLI, App Intents, plugin packaging and optional scoped MCP access independently. |
| M5 · Interaction | Answer a live request through a supported channel. | Start with one Codex App Server connection. Prove revocation, competing replies, lost receipts and safe fallback before exposing any action. |
| M6 · Coordination | Hand a specific revision from one agent to another for review. | Require preview and consent. Reject changed revisions and prevent duplicate dispatch after an uncertain response. |

## Release boundaries

M0 is an experiment. Keep tmux optional for users and mandatory in the experiment. If either CLI lacks an exact route or no desktop host has a usable GUI path, stop for a scope decision before M1. Keep missing evidence pending. Keep fixtures for CI. They cannot replace the live trial.

M1 through M3 deliver observation and navigation. M4 through M6 each need a separate proposal, decision on permissions, budget and failure tests. A later milestone cannot silently expand an earlier grant. The [integration guide](integrations.md) describes these boundaries.

## When to stop

- If the user cannot distinguish two sessions, fix the binding or keep instructions as the only action.
- If hooks slow the CLI, reduce subscriptions and compare the same workload again. Preserve all accepted requests.
- If the device budget fails, disable the affected integration or surface until a new trace passes.
- If a provider withdraws support, revoke its actions. Leave the user's original workflow available.
