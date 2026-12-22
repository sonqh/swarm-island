# Assistant trial

This trial answers one question: what can Claude Code and Codex tell us, and can we open the right tab? It belongs to the tasks 1.1 to 1.4 of [change 007](../openspec/changes/007-assistants/tasks.md). No runtime code of that change starts before its records exist. Nobody has run it yet.

## Approved scope

The owner approved this scope on 2026-12-22. Ask again before any step outside it.

- One empty test repository with two worktrees that have the same folder name
- Hooks only in the settings of that project, where the provider allows it
- The installed versions of Claude Code and Codex, without an update during the trial
- At most 20 short turns for each provider. They use the paid quota of the owner.
- Removal of every hook at the end, and a comparison of the settings with a copy from before

Stop at once if a hook appears in another project or a native prompt no longer shows. Stop also if a settings file has an unknown change. Always do the cleanup, also after a stop.

## The probe

`Benchmarks/probe/probe.mjs` is the command of each trial hook. It gets the provider and the event as arguments, reads the JSON from standard input and appends one line to `Benchmarks/local/probe.jsonl`. It prints nothing and exits with code 0.

It records the event name, the time, its own run time, and each key with the type and the size of its value. It also records the process chain: process ID, parent, name, path, terminal device, and the team and identifier of the signature. For each process it adds the process group and the foreground group of its terminal. It never records a value of a prompt, command, path or answer. `--hold <seconds>` keeps the process alive, to see what happens to a waiting hook.

## Order

1. Claude Code in Terminal. This round decides if the change goes on.
2. Codex in Terminal.
3. Routes only: iTerm2, tmux with one and two clients, both desktop apps. A gap here removes one route and nothing else.

## What to try

| Key | Try this | Look for |
| --- | --- | --- |
| `permission-event` | Ask for a command that needs a permission | An event before or together with the prompt, and the key with the command |
| `question-event` | Let Claude ask with `AskUserQuestion` | The question in `tool_input` |
| `plan-event` | Finish plan mode | An event before the plan prompt |
| `plain-question` | Let a turn end with a question in the text | Only `Stop`? Then the island shows a result and not a request. |
| `answer-event` | Allow the command and let it run for 60 seconds | Which event comes first after the answer, and when |
| `deny-event` | Deny a command | The next event of the session |
| `parallel-tools` | Ask for two tools at the same time, one with a prompt | If the end of one tool arrives while the other prompt waits |
| `stop-text` | End a normal turn | The size of `last_assistant_message` |
| `failure-event` | Turn off the network during a turn | An event, or silence |
| `process-chain` | Read the chain in the probe file | The process of the provider above the shell of the hook |
| `signature` | Compare the signature of that process with the installed tool | A stable team and identifier, or an unsigned Node script |
| `tty` | Compare the device with `tty` in the tab | The same device |
| `tab-focus` | Open two tabs in two windows and run the script of 007/D10 | The right tab gets the keyboard |
| `tab-refused` | End the session, then run the script again | The focus stays |
| `tab-suspended` | Press Ctrl-Z in the session, compare the two process groups, then try the route of 007/D10 | The groups differ and the focus stays |
| `foreground-tool` | Compare the two groups while a prompt waits and during the 60 seconds of `answer-event` | The groups are the same each time |
| `tmux-suspended` | Suspend the assistant in a pane, then in a second try the only tmux client. Try the route of 007/D11 each time | The focus and the selected pane stay |
| `prompt-visible` | Run the probe with `--hold 30` for `PermissionRequest` | If the terminal shows its prompt during the wait, and if an answer ends the probe |
| `tool-delay-ms` | Run 20 small tool calls without a hook and with an async hook | The median difference |
| `cleanup` | Remove the hooks and compare the files | No difference |

## After the trial

Write one record per provider from the [template](verification/template.md). Mark a missing event as `Not supported` and say how you tried it. Then correct the tables D1 and D3 in the [design](../openspec/changes/007-assistants/design.md). If `permission-event` or `process-chain` fails for a provider, ask the owner whether that provider stays in the first release. If `tab-suspended` or `tmux-suspended` fails, leave that route out. If `foreground-tool` fails, stop and ask the owner.
