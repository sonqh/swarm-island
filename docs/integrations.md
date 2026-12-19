# Provider integrations

The first release will observe local Claude Code and Codex sessions. It will offer navigation only after a trusted registration identifies one destination. All compatibility entries below are candidates for testing. M0 evidence is pending for every version.

## What each host can prove

The links below describe provider interfaces. The proposed tests do not claim that a version works on a Mac. Keep documented behavior, assumptions, live observations and replay results separate in the [matrix](feasibility.md).

| Host | Documented interface | Proposed check |
| --- | --- | --- |
| Claude Desktop | The [Code tab](https://code.claude.com/docs/en/desktop) runs Claude Code. Chat and Cowork are separate surfaces. | Test Code locally. Keep Chat and Cowork off unless each has its own evidence. Do not infer a conversation link. |
| Codex desktop | [Local thread links](https://developers.openai.com/codex/app/commands) include `codex://threads/<thread-id>`. | Use only a registered local ID with a verified handler. Reject arbitrary URLs, query strings, new threads and unknown IDs. Check actual focus. |
| Codex cloud | [Hook support](https://developers.openai.com/codex/hooks) differs by execution environment. | Keep cloud out of scope. Never infer a cloud grant from a local event. |
| Plain terminal | Provider hooks and host navigation have different owners. | Test both CLIs in separate tabs without tmux. A tab title cannot identify a session. |
| tmux | The [manual](https://man.openbsd.org/tmux.1) defines pane, window and client targets. | Test as an optional route. Keep all other hosts usable without it. |

Require a tested grant for each action. “Open app” only activates the chosen app. It never earns credit for an exact conversation, tab or pane. Offer instructions when identity is missing. A failed exact action requires a new choice before app activation.

## How to qualify an adapter

Capture synthetic examples by provider, version, host, configuration and event kind. Pair each input with expected normalized fields, omissions, confidence and allowed actions. Include missing IDs, new fields, invalid payloads and delayed events. An unsupported version gets only the capabilities that its fixtures and live trial prove.

Treat `observe`, `snapshot`, `focus`, `reply`, `approve`, `interrupt`, `resume` and `start` as separate grants. Default each to off. Intersect tested provider support with user consent, policy, current session scope and channel health. Apply the release scope last. Repeat the check immediately before invoking an action.

| Source | Proposed mapping | Boundary to test |
| --- | --- | --- |
| [Claude Code hooks](https://code.claude.com/docs/en/hooks) | Map submission, permission, notification, child and turn events. Keep `prompt_id` and `agent_id` when available. | Test `PermissionRequest` without `tool_use_id`. A permission notification can be delayed or absent. Never count both signals as distinct requests. |
| [Claude CLI](https://code.claude.com/docs/en/cli-reference) | Offer `claude agents --json` only on demand for supported versions. | [Agent View](https://code.claude.com/docs/en/agent-view) has a limited scope. Do not infer that a missing interactive session ended. Explain how to attach to an identified background session. |
| [Codex hooks](https://developers.openai.com/codex/hooks) | Test `PermissionRequest` as a hint. Use lifecycle events and `turn_id` when present. Map `SubagentStop` separately from `Stop`. | Child events can share the parent session ID. Background hooks can arrive out of order or disappear. Compact can cause `SessionStart`. |
| [tmux](https://man.openbsd.org/tmux.1) | Bind a trusted local session to the server lifetime, client, window and pane. | A reused pane ID or two possible clients must lead to instructions. Check the host terminal window before focusing it. |

Filter at the source. Avoid per-token and routine per-tool subscriptions. An observation helper must never return a provider permission decision, blocking directive or model context. Keep normal prompts available when SwarmIsland is absent. Local hooks provide no general coverage of sessions running in the cloud.

A provider can lack a scoped request ID and still support navigation. Keep the signal unconfirmed. Require a separate binding to the live session before offering focus. Invalidate that binding when the session ends or changes, even if the shell stays open. See the [M0 focus checks](feasibility.md#what-counts-as-a-successful-return).

## Installation and removal

1. Read the chosen app configuration only when the user starts setup. Never scan installed apps or home directories. Respect managed restrictions and the provider's trust flow.
2. Preview an exact diff and supported events. Preserve all unrelated hooks. Enable only the selected provider and workspace.
3. Apply once under explicit consent. Recheck the original revision before writing. Abort on conflict. Keep enough local ownership metadata for removal.
4. On disable, revoke grants and cancel subscriptions. On uninstall, remove only unchanged entries that SwarmIsland owns. Keep conflicting edits and explain manual recovery. A desktop path must support setup, a connection check and removal through the GUI.

## M4 · Customization

- Package [Claude Code plugins](https://code.claude.com/docs/en/plugins) and [Codex plugins](https://developers.openai.com/codex/plugins) around the same local helper where supported. Keep permissions independent.
- Add [Copilot CLI hooks](https://docs.github.com/en/copilot/reference/hooks-reference) as a third adapter. Its permission event can precede policy resolution. Do not assume a person saw a prompt.
- Allow personal filters for waits and failures per workspace. A repository cannot expand permissions or install executable code into the resident app.
- Expose a user invoked CLI and [App Intents](https://developer.apple.com/documentation/appintents) for counts, private mode and navigation. Keep private details out of Spotlight suggestions.
- Offer an optional [MCP server](https://modelcontextprotocol.io/docs/learn/architecture) for scoped metadata queries such as `list_waiting`. Default it off. Do not expose transcripts, external approvals or cross-workspace access.
- Accept optional `spec-ctx` task references, verification outcomes and handoff availability on explicit updates. A completed turn cannot mark a task complete. Never watch `.ctx` or schedule CLI calls.

## M5 · Live control

Start with one authorized [Codex App Server](https://developers.openai.com/codex/app-server) connection. Use `thread/read` for a requested snapshot. It does not subscribe. Treat `thread/resume` as a separate action with lifecycle effects. Opt out of unnecessary deltas by name. Never assume a new server controls sessions from another instance.

Bind an incoming server request to its channel generation, thread, turn, item and request identity. Process `serverRequest/resolved` as closure. Wait for separate evidence of the tool outcome. Test a competing response, cancellation and a lost acknowledgement under [ADR-002](../decisions/ADR-002-control-boundary.md).

For app managed Claude sessions, evaluate [Agent SDK callbacks](https://code.claude.com/docs/en/agent-sdk/user-input). Evaluate [Channels](https://code.claude.com/docs/en/channels-reference) separately under the provider's current eligibility and policy. For [ACP](https://agentclientprotocol.com/protocol/prompt-turn), use session updates and permission requests only as a connected client. Check [session loading support](https://agentclientprotocol.com/protocol/session-setup) before recovery.

## M6 · Handoff

A developer may ask Codex to review a change from Claude. Preview the workspace, exact revision, selected diff, access scope and expected cost when known. Require explicit confirmation. Recheck the revision before dispatch. Pass selected references only.

Give the transfer a stable ID. The chosen executor owns durable receipts, retries, cancellation and spending limits. Reconcile an uncertain receipt before another dispatch. Keep the native tools usable independently. Revisit persistence and energy costs if SwarmIsland ever takes ownership of unattended execution.
