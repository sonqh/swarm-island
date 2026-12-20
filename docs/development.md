# Set up a Mac for SwarmIsland

Run the setup check from the repository root. It changes nothing and prints a fix for each gap.

```sh
node scripts/doctor.mjs
```

The check exits with code 0 when the Mac can build, test and run the design checks. A gap marked M0, M2 or M3 blocks only that milestone. The last line shows the plan state from `spec-ctx`. While it needs the owner, do not start a task.

The tool versions come from [`spec-ctx.toml`](../spec-ctx.toml) and the [CI workflow](../.github/workflows/specs.yml). Use `npx` with those versions. A global `openspec` or `spec-ctx` may have a different version and give a different result.

## Build and test

`Package.swift` does not exist yet. Task 2.1 adds it. After that, run the tests through the wrapper.

```sh
bash scripts/test.sh --filter IdleTests
```

`swift test --filter` exits with code 0 even when the filter matches no test. The wrapper exits with code 1 in that case.

Format Swift code with the version in Xcode. The settings are in `.swift-format`.

```sh
xcrun swift-format format --in-place --recursive Sources Tests Benchmarks
xcrun swift-format lint --strict --recursive Sources Tests Benchmarks
```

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
