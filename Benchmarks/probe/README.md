# Run the assistant trial

These steps prepare task 007/1.2 on the owner's Mac. [The trial](../../docs/feasibility.md) owns the approved scope, the stop rules and the list of things to try. The trial has not run yet.

## 1. Test the probe without a provider

Run this in Terminal, from the root of this repository. It uses no quota.

```sh
node --test Benchmarks/probe/probe.test.mjs
echo '{}' | node Benchmarks/probe/probe.mjs claude Stop
tail -1 Benchmarks/local/probe.jsonl
tty
```

Continue only if all of this is true:

- The tests pass, and the second command prints nothing.
- The chain goes from `node` through your shell to `Terminal`.
- The device of the shell in the chain is the one that `tty` prints.
- `chainState` is `ok`.
- Each process has a path, and its `signature` is not `unknown`. A process of the system, such as `login`, may miss both.

The parsers follow the documented output of `ps`, `codesign` and `lsof`. No comparison with a real Mac exists yet, so correct them here before the first turn.

## 2. Copy the settings and make the test repository

```sh
mkdir -p ~/swarm-trial/before
cp ~/.claude/settings.json ~/.codex/hooks.json ~/.codex/config.toml ~/swarm-trial/before/
git init ~/swarm-trial/main
git -C ~/swarm-trial/main commit --allow-empty -m start
git -C ~/swarm-trial/main worktree add ~/swarm-trial/a/website
git -C ~/swarm-trial/main worktree add -b second ~/swarm-trial/b/website
```

A message from `cp` about a missing file is fine. Write down which file was missing, because it must also be missing at the end.

## 3. Add the hooks for Claude Code

Run this from the root of this repository. It writes only to the two worktrees.

```sh
node --input-type=module - "$PWD/Benchmarks/probe/probe.mjs" ~/swarm-trial/{a,b}/website <<'JS'
import { mkdirSync, writeFileSync } from 'node:fs'
const [probe, ...projects] = process.argv.slice(2)
const names = ['SessionStart', 'UserPromptSubmit', 'PermissionRequest', 'PreToolUse', 'Notification', 'PostToolUse',
  'PostToolUseFailure', 'SubagentStop', 'Stop', 'StopFailure', 'Interrupt', 'SessionEnd']
const entry = name => ({
  ...(name === 'PreToolUse' && { matcher: 'AskUserQuestion|ExitPlanMode' }),
  hooks: [{ type: 'command', command: `"${process.execPath}" "${probe}" claude ${name}`, ...(name.startsWith('PostToolUse') && { async: true }) }],
})
const hooks = Object.fromEntries(names.map(name => [name, [entry(name)]]))
for (const project of projects) {
  mkdirSync(`${project}/.claude`, { recursive: true })
  writeFileSync(`${project}/.claude/settings.local.json`, JSON.stringify({ hooks }, null, 2))
}
JS
```

Start `claude` in `~/swarm-trial/a/website` and work through the table of the trial. Follow the record in a second tab with `tail -f Benchmarks/local/probe.jsonl`.

For `prompt-visible`, add `--hold 30` to the command of `PermissionRequest`. The second line then has the `reason`: `finished` or a signal. If no second line exists after 35 seconds, the provider probably killed the probe with `SIGKILL`.

For `tool-delay-ms`, ask for the 20 small calls once with the hooks and once without them. For the second run, rename `settings.local.json` in one worktree and start a new session there. Rename it back after that.

## 4. Read a line

- `keys` has the path, the type and the size in bytes of each value. `(other)` stands for a nested key that is not in the list of `record.mjs`, because its name can be private.
- The size of `tool_name` tells the tools apart: `Bash` has 4 bytes, `Read` too, `ExitPlanMode` 12 and `AskUserQuestion` 15. For `parallel-tools`, use two tools with different sizes, such as `Bash` and `WebFetch`.
- `chain` starts at the probe. A tool can start its hooks without a terminal, so read `tty`, `group` and `foreground` in the row of the provider.
- `input` is `ok`, `empty`, `invalid`, `stalled` or `too large`.
- `chainState` is `ok`, `failed` or `stalled`. The last two mean that a tool of macOS gave no answer in time. Do not count such a line as a finding about the provider.

## 5. Clean up, also after a stop

1. End every session of the trial.
2. Compare each copied file with its original, for example `diff ~/swarm-trial/before/settings.json ~/.claude/settings.json`. No output means no difference.
3. Claude Code also keeps `~/.claude.json` with the state of each project. Expect entries for the trial folders there, and name them in the record. Do not copy or quote this file, because it holds account data.
4. After the record is complete, delete `~/swarm-trial`. The copied settings in it can contain a token.

For Codex, task 1.3 puts the same events in `.codex/hooks.json` of the project. Codex runs them only after you trust the project and the hooks. That trust can change `~/.codex/config.toml`, so compare this file too. Its documents allow at most 3 seconds for `Interrupt` and `SessionEnd`.
