# Tasks

Give each lesson in the text of the pull request. The lead adds it to `docs/lessons.md`.

## 1. Suite

After: 008

- [x] 1.1 Write the report of D1 in `Benchmarks/report.mjs` and its tests in `scripts/report.test.mjs`. Test a missing counter, a p95 above 100 ms for one input only, and 45 MiB plus 9 MiB for a helper. [REQ-RES-003] Verify: `node --test scripts/report.test.mjs`

- [x] 1.2 Write the `BENCH` build of D3 in `Sources/SwarmIslandApp/Bench.swift` and `Sources/SwarmIslandApp/PanelPresenter.swift`. Write the suite of D2 and D4 in `Benchmarks/run.sh` and `scripts/checks/everyday.sh`. [REQ-RES-003] Verify: `node scripts/hosted-mac.mjs step "Checks of the epic"`
