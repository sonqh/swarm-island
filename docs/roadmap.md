# SwarmIsland roadmap

Prove that a developer can return to the right session with less effort. Expand permissions only after that workflow works on a MacBook.

M0 awaits approval. [Change 001](../openspec/changes/001-resident-sessions/tasks.md) covers M0 through M3. Its plan question remains open. A design review grants no permission to start implementation.

| Stage | User outcome | Evidence to proceed |
| --- | --- | --- |
| M0 · Integration feasibility | Locate a live Claude Code or Codex session in tmux. | [Two real CLIs](feasibility.md), a live attention signal from each, an exact return and safe refusals per supported binding, versioned fixtures and reviewed mappings. |
| M1 · Core runtime | Concurrent requests retain their owners through late events and disconnects. | Replays, socket tests, pressure tests and a quiet fake clock meet the [contract](architecture.md). |
| M2 · Native experience | Return to the selected pane from the menu bar, keyboard or notch. | Check keyboard navigation first. Then test dwell, screen removal, accessibility, privacy and focus on a Mac. |
| M3 · Daily use | Keep the app running on battery without slowing normal work. | Meet [resource and navigation targets](performance.md) with both providers. Demonstrate opt in, removal and recovery. |
| M4 · Extensibility | Choose signals by workspace and use other tools to reach the same queue. | Add Copilot CLI without provider logic in views. Test CLI, App Intents, plugin packaging and optional scoped MCP access independently. |
| M5 · Interaction | Answer a live request through a supported channel. | Start with one Codex App Server connection. Prove revocation, competing replies, lost receipts and safe fallback before exposing any action. |
| M6 · Coordination | Hand a specific revision from one agent to another for review. | Require preview and consent. Reject changed revisions and prevent duplicate dispatch after an uncertain response. |

## Release boundaries

M0 is an experiment. If a CLI lacks a reliable binding, narrow the support matrix and review the impact before M1. Keep fixtures for CI. They cannot replace the live trial.

M1 through M3 deliver observation and navigation. M4 through M6 each need a separate proposal, decision on permissions, budget and failure tests. A later milestone cannot silently expand an earlier grant. The [integration guide](integrations.md) describes these boundaries.

## When to stop

- If the user cannot distinguish two sessions, fix the binding or keep instructions as the only action.
- If hooks slow the CLI, reduce subscriptions and compare the same workload again. Preserve all accepted requests.
- If the device budget fails, disable the affected integration or surface until a new trace passes.
- If a provider withdraws support, revoke its actions. Leave the user's original workflow available.
