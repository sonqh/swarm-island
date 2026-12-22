# Assistant integrations

SwarmIsland observes local sessions of Claude Code and Codex through their hooks. It opens the app or the tab of a session and does nothing else. The [design of change 007](../openspec/changes/007-assistants/design.md) has the event table and the exact limits. This page keeps the links to the provider documents and the rules for a new provider.

No version is tested yet. The [trial](feasibility.md) fills this gap.

## Sources

| Host | Document | What we use |
| --- | --- | --- |
| Claude Code | [Hooks](https://code.claude.com/docs/en/hooks), [settings](https://code.claude.com/docs/en/settings) | Lifecycle, permission and tool events |
| Claude desktop app | [Code tab](https://code.claude.com/docs/en/desktop) | The same hooks. Only the app can be opened. |
| Codex | [Hooks](https://developers.openai.com/codex/hooks) | The same kinds of events, except a failed turn |
| Codex desktop app | [Commands and links](https://developers.openai.com/codex/app/commands) | Test the link to a local thread. Never use a link from a hook. |
| tmux | [Manual](https://man.openbsd.org/tmux.1) | Panes and clients of the default server |

Cloud sessions stay out. Their hooks run on another machine.

## Rules for each provider

1. Offer a provider only after its live trial. A made up event proves the parser and nothing about the provider.
2. Use the fewest events that keep the state correct. Each event starts a process on the user's Mac.
3. Read only the keys that the mapping table names. Send text only with consent.
4. Treat a missing key as unknown. Do not guess it from another one.
5. Keep one fixture for each event and tested version. A new version without a fixture gets a warning in Settings.
6. The provider keeps every decision. The helper prints nothing and always exits with code 0.

## Setup and removal

Setup starts only when the user selects Connect. The app then reads the settings file of that provider and no other file. It shows the exact lines, writes after a click and stops if the file changed since the preview. Disconnect removes our lines and keeps everything else, also a line of ours that the user edited. A setting that an organization manages stays as it is.

## Later ideas

These notes are not a plan. Each idea needs its own change.

- Plugins for [Claude Code](https://code.claude.com/docs/en/plugins) and [Codex](https://developers.openai.com/codex/plugins) can carry the same helper, and the user would not need a settings edit.
- [Copilot CLI hooks](https://docs.github.com/en/copilot/reference/hooks-reference) can be a third source. Its permission event can come before a policy answers it.
- [Codex App Server](https://developers.openai.com/codex/app-server) and the [Agent SDK](https://code.claude.com/docs/en/agent-sdk/user-input) have request IDs. They are the first candidates for an answer from the island, under [ADR-002](../decisions/ADR-002-control-boundary.md).
