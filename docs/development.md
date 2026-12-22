# Set up a Mac for SwarmIsland

Run the setup check from the repository root. It changes nothing and prints a fix for each gap.

```sh
node scripts/doctor.mjs
```

The check exits with code 0 when the Mac can build, test and run the design checks. A gap with the number of a change, for example 006, blocks only that change. The last line shows the plan state from `spec-ctx`. While it needs the owner, do not start a task.

The tool versions come from [`spec-ctx.toml`](../spec-ctx.toml) and the [CI workflow](../.github/workflows/specs.yml). Use `npx` with those versions. A global `openspec` or `spec-ctx` may have a different version and give a different result.

## Build and test

`Package.swift` does not exist yet. Task 003/1.1 adds it. After that, run the tests through the wrapper.

```sh
bash scripts/test.sh --filter IdleTests
```

`swift test --filter` exits with code 0 even when the filter matches no test. The wrapper exits with code 1 in that case.

Format Swift code with the version in Xcode. The settings are in `.swift-format`.

```sh
xcrun swift-format format --in-place --recursive Sources Tests Benchmarks
xcrun swift-format lint --strict --recursive Sources Tests Benchmarks
```

## Let Claude Code do a task

The plans are written so that Claude Sonnet can do one task without the conversation that led to them. `spec-ctx context <task>` prints the requirements, the scenarios and the decisions of a task, at most about 6000 tokens.

1. Approve the plan of the change. `spec-ctx next --json` shows the question.
2. Start a session in the repository on the Mac, for example with `claude --model sonnet`. Keep the effort at high.
3. Type `/next-task`, or `/next-task 004/2.1` for one task.
4. Read the report and the diff. Look at the images for a view. Commit the task.
5. Type `/clear` and start the next task.

Use a second worktree for a second task at the same time, and only if both tasks change different files. Read a task yourself first when its last line needs a check on a Mac.

The project settings in `.claude/settings.json` allow the test and check commands without a question. They ask before a plan approval is recorded. A hook formats Swift files and lints Markdown after each edit.

## Measure a process

The sampler runs outside the app and reads the counters that macOS keeps for each process. This example applies the idle limits for 30 minutes. Replace `12345` with the process ID of the app.

```sh
mkdir -p Benchmarks/local
swift Benchmarks/measure.swift --pid 12345 --seconds 1800 \
  --max-cpu 0.2 --max-steady-mib 50 > Benchmarks/local/idle.json
```

Select the app with `--pid`, so that an early exit or a restart fails the run. Add `--name` for each helper. The totals combine all selected processes. Steady footprint is the median of the samples.

| Exit code | Meaning |
| --- | --- |
| 0 | The run is complete and within the limits you gave |
| 1 | The run is complete and over a limit |
| 2 | Usage error |
| 3 | Evidence is missing, for example because the app quit |

A helper that lives for less than one interval can escape the sampler. Count those helpers, rendered frames and timers with an Instruments trace. Git ignores `Benchmarks/local/`. Take the limits and the number of runs from the [resource budgets](performance.md).

## Record a problem

Keep a local draft when `spec-ctx` or the workflow hides a failure or costs extra work. The [feedback guide](feedback.md) explains what to write and when to publish it.

```sh
node scripts/feedback.mjs list
node scripts/feedback.mjs spec-ctx bug short-description
```
