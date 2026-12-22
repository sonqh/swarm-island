# Know when an assistant needs you

## Why

Claude Code or Codex works for ten minutes and then waits for one answer. The user is in another window and finds out late. With several projects open, the user also has to find the right terminal tab.

This is the last part of the first release. The everyday features work without it, and a person without an AI tool never sees it.

## What Changes

- A trial on the owner's Mac comes first. It decides what each tool can report and which tab the app can open.
- A small helper sends hook events of Claude Code and Codex to the app.
- A marker beside the notch, a short message with the question or the result, rows in Next, and a list of all tasks.
- One click goes to the exact terminal tab or tmux pane, if the app can prove it. Otherwise the app says how to find it.
- Setup in Settings with a preview of each changed line and a clean removal.

## Capabilities

### New Capabilities

- `integrations` limits each tool to the evidence and the routes that the trial proved.
- `sessions` keeps tasks, requests and results apart.

### Modified Capabilities

- `resident-runtime` gets the limits for the helper and the socket.
- `panel` gets the marker, the messages and the task list.

## Changes to the plan that the owner approved on 2026-12-20

- It runs last. The shell and the panel moved to change 003, the daily limits to change 006.
- A signal from a real provider process is "reported" and reads "Claude needs you". The owner agreed on 2026-12-22.
- Requests clear on the next event of the task. The process lookup finds the terminal. The owner agreed on 2026-12-22.
- The app opens a tab only while the assistant is in the foreground of its terminal. After Ctrl-Z, the shell would run what the user types. The owner agreed on 2026-12-22.
- Snapshots, live streams, sequence numbers and reserved queue slots left the plan. They served a connected adapter, and the first release has none. Bring them back with that adapter.
- Trials with ten other people moved behind the first release.

## Success

During five workdays with both tools, the owner misses no request and never lands in a wrong tab. An answered request disappears at the latest with the next event of its task. The hooks add at most 50 ms to a tool call.

## Out of scope

An answer or approval from the island, the start or stop of a task, a transcript reader and cost numbers stay out. Other tools, cloud sessions and a public interface stay out too. See the [roadmap](../../../docs/roadmap.md).
