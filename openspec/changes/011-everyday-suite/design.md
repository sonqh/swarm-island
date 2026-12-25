# A suite that never passes without a number

## Context

`Benchmarks/measure.swift` reads CPU and memory of a process from outside. `docs/performance.md` has the limits.

## Decisions

- D1 **Report.** `Benchmarks/report.mjs` reads the raw values and adds each helper to the app. The limits are the rows Idle, Open Home and Panel lifecycle of `docs/performance.md`. A missing value is `pending`, and the exit code is not 0. It names the commit, the Mac, the build and each unit. Refs: REQ-RES-003
- D2 **Suite.** `Benchmarks/run.sh --suite everyday` starts `Benchmarks/measure.swift` for 30 idle minutes. First the owner opens and closes the island and types `yes` when every feature is on. Without that word the idle rows stay `pending`. Then it runs the `BENCH` build. It writes `Benchmarks/local/everyday.json` and a summary. `--helper <name>` adds a helper by its name, so that change 005 needs no new code here. Task 007/6.1 adds a suite to the same script later. Refs: REQ-RES-003
- D3 **First frame.** `Sources/SwarmIslandApp/Bench.swift` is inside `#if BENCH`. It opens and closes Home 100 times for each input, a click and the shortcut. It prints the time from the event to the commit of the first frame. Then it opens and closes 1000 times and prints the footprint before and after. macOS has no public number of observers, so that row stays `pending`. The counts of frames, timers and helper starts come from an Instruments trace, and `report.mjs --from` adds them. `PanelPresenter.swift` calls it from one place, also inside `#if BENCH`. Do not edit `AppMain.swift`, because change 010 owns it. Refs: REQ-RES-003
- D4 **Self test.** `--self-test` uses 5 seconds, 3 openings for each input and 10 cycles. It proves that each value arrives. It does not compare them with the limits, because a virtual Mac has other numbers. `scripts/checks/everyday.sh` runs it and also looks for the text and the symbols of `Bench.swift` in the normal build. Refs: REQ-RES-003

## Lanes

- **What must finish first?** Change 008.
- **Which groups are independent?** There is one group.
- **Who owns a shared file?** This change alone edits `PanelPresenter.swift` in the epic.
- **Is one group enough?** Yes. The report could be a second lane, but it is small and a lane costs a merge.

## Risks / Trade-offs

- If the first frame cannot be measured from `PanelPresenter.swift`, stop and ask. Do not take `AppMain.swift`.
