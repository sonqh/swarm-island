# Readiness review of the direct download

Date: 2026-12-22. Scope: the original design, without the Mac App Store. The review compares the plan with the prototype and with the hook references of [Claude Code](https://code.claude.com/docs/en/hooks.md) and [Codex](https://learn.chatgpt.com/docs/hooks.md). Nobody ran a test on a Mac for it.

Three design problems and one approval stop M0. The other items are tests for M0 or gaps in later plans.

## Fix the design before M0

### Every hook signal reads "May need you"

The architecture treats each hook as a hint. Only a trusted adapter can confirm a request, and the first release has no such adapter for either CLI. The prototype says "Claude needs you" and puts confirmed requests first. The native app could show neither.

Proposal: add a level named "reported". The app reads the process ID of the socket peer from macOS and follows its parents to a running `claude` or `codex` process. A signal from such a process reads "Claude needs you". It still cannot approve a tool or close another session's request.

### Nothing tells us that you answered

Neither hook reference lists an event for the answer to a permission prompt. Suppose you allow a test run of ten minutes in the terminal. The next event may arrive ten minutes later, and the island would ask for you all that time.

Proposal, in this order:

1. Test if the provider ends the waiting hook process when you answer in the terminal. If it does, the closed connection is the answer.
2. Otherwise clear the request on the next event of that session. Show "Asked at 10:15" so that an old request looks old.

### No rule says how a session gets its terminal

An exact return needs a trusted registration, and a hook cannot supply it. The plan does not say what does. M0 cannot pass without this rule.

Proposal: use the same process lookup. The app reads the terminal device of the provider process from macOS. It then matches that device to a terminal tab or a tmux pane. The payload plays no part. Start with Terminal and iTerm2. Selection of a tab needs the macOS Automation permission, so ask at the first use.

## Approve before M0

The live trial changes hook settings and uses paid turns. The plan requires approval of its scope. This is a suggestion:

- One empty test repository and two worktrees
- Hooks in the project settings only, where the provider allows it
- The installed versions of Claude Code and Codex, with no update during the trial
- At most 20 short turns for each provider
- Removal of every hook at the end, with a comparison of the settings before and after

## Test during M0

| Unknown | Why it matters | Test |
| --- | --- | --- |
| Does a question at the end of an answer look like a finished task? | `Stop` fires in both cases. The island would say "finished" when the assistant asked you something. | Read `AskUserQuestion` through `PreToolUse`. End a turn with a plain question and record the events. |
| Does the terminal show its prompt while a `PermissionRequest` hook waits? | If not, a hook that waits hides the prompt from you. | Hold the hook for 30 seconds and look at the terminal. |
| How does Codex report a failed turn? | Its reference lists no failure event. The prototype shows a Codex failure. | Cut the network during a turn and record the events. |
| Where does the task name come from? | Claude Code sends `session_title` only for a named session. | Fall back to the project name and the start time. |
| Does the adapter read and control YouTube in Edge and Chrome? | [ADR-006](../decisions/ADR-006-now-playing-source.md) depends on it. | Run the trial in that record. |
| What happens on a MacBook Pro with a Dynamic Island? | Our panel could cover the system island. | Use the menu bar on that model until someone tests it. |
| Can macOS 27.3 Live Activities replace the closed island? | The system would draw it. An app normally starts one only while it is in front. | Try to start one from a hook event. |

## Gaps in the plan

- Change 001 covers assistants only. Music, meetings, Shelf, the timer and the Next list have no requirement or milestone. They need a change of their own after M2.
- `docs/product.md` keeps media and calendar out of scope, but the prototype and the owner include them. Update the page in that change.
- ADR-002, ADR-003 and ADR-004 still say "proposed", although the approved plan depends on them. Decide each one before M1.
- No document covers signing, notarization or updates. A direct download needs all three, and a Developer ID needs a paid Apple account. Add this work to M3.
- M0 requires desktop, both CLIs and tmux to pass together. Make Claude Code in Terminal the first pass. Record the others without a stop.
- The limits for 64 sources and 10000 events exceed any use we expect. Keep the size and slot limits. Move the burst test after the first daily use.

## Suggested order

1. Decide the three design proposals and the trial scope.
2. Run M0 for Claude Code in Terminal, then Codex, then tmux and desktop.
3. Build one thin path in Swift: one hook, the socket, one row and one Open button.
4. Use it every day for a week before the rest of M1.
