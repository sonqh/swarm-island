## 1. M0 Integration feasibility

- [ ] 1.1 After approval, run the planned desktop, plain CLI and tmux trials for Claude Code and Codex. Record live attention, keyboard focus, refusals, costs and cleanup on success, failure or cancellation. Add a checker and redacted results in `docs/verification/001-providers.md`. [REQ-INT-001] [REQ-INT-003] [REQ-INT-004] [REQ-INT-005] Verify: `bash Benchmarks/probe.sh --check docs/verification/001-providers.md`
- [ ] 1.2 Derive synthetic fixtures for both providers and record the contract review. Cover missing IDs, late events and broken matrix copies. Require live evidence of an exact return and safe refusals for each claimed exact binding. [REQ-INT-001] [REQ-INT-002] [REQ-INT-003] Verify: `bash Benchmarks/probe.sh --check-fixtures Tests/Fixtures`

## 2. M1 Core runtime

- [ ] 2.1 Create `Package.swift` and SwarmIslandCore. Count lifecycle effects with a fake clock in `Tests/SwarmIslandCoreTests/IdleTests.swift`. [REQ-RES-001] Verify: `bash scripts/test.sh --filter IdleTests`
- [ ] 2.2 Bound the registry, queues, requests and markers. Race trusted callbacks against full hook reads and queue limits. Test subscription caps, saturation, admission and release. [REQ-RES-002] [REQ-RES-004] Verify: `bash scripts/test.sh --filter CapacityTests`
- [ ] 2.3 Implement identity and independent state transitions. Replay overlapping IDs, child completion and compaction. [REQ-SES-001] [REQ-SES-005] Verify: `bash scripts/test.sh --filter SessionTests`
- [ ] 2.4 Test waiting order, stale actions, clearing, sequence gaps and all 24 request permutations. [REQ-SES-002] [REQ-SES-004] [REQ-SES-005] Verify: `bash scripts/test.sh --filter QueueTests`
- [ ] 2.5 Add SwarmIslandAgents and SwarmIslandHook. Test socket admission, untrusted peers, EOF, stalled receipts, independent deadlines, late callbacks, missing listener, privacy and partial frames. [REQ-SES-003] [REQ-SES-005] [REQ-RES-002] [REQ-RES-004] Verify: `bash scripts/test.sh --filter TransportTests`
- [ ] 2.6 Map both provider fixtures. Enforce host grants, private handles, source guarantees, version gates, snapshots and lost streams. [REQ-INT-005] [REQ-INT-002] [REQ-SES-004] [REQ-SES-005] Verify: `bash scripts/test.sh --filter AdapterTests`

## 3. M2 Native experience

- [ ] 3.1 Add SwarmIslandSystem and SwarmIslandApp. Bind the menu bar and keyboard selection to a trusted destination. Test typed routes, missing request IDs, session replacement during dispatch and ambiguous targets. [REQ-INT-005] [REQ-INT-003] [REQ-UI-002] [REQ-UI-004] Verify: `bash scripts/test.sh --filter SelectionTests`
- [ ] 3.2 Add the notch panel. Test dwell, focus, counts, details, stable selection and cancellation. [REQ-UI-005] [REQ-UI-001] [REQ-UI-002] [REQ-UI-004] [REQ-RES-001] Verify: `bash scripts/test.sh --filter PanelTests`
- [ ] 3.3 Test display rebinding, lock, private mode, accessibility and observer teardown. [REQ-UI-003] [REQ-RES-001] Verify: `bash scripts/test.sh --filter DisplayTests`
- [ ] 3.4 Test sample isolation, GUI setup, repeated installation, revocation, conflict handling and safe removal. [REQ-UI-005] [REQ-INT-002] [REQ-INT-004] Verify: `bash scripts/test.sh --filter ConfigurationTests`

## 4. M3 Daily use

- [ ] 4.1 Build the Release app and helper. Replay the two session journey and reject incomplete traces or lost requests. [REQ-RES-003] [REQ-RES-005] [REQ-UI-004] Verify: `bash Benchmarks/run.sh --suite smoke`
- [ ] 4.2 Run `bash Benchmarks/run.sh --suite release` separately on a Mac. Record A through E, daily costs, first use and both navigation trials before closing. [REQ-UI-005] [REQ-RES-003] [REQ-RES-005] [REQ-UI-004] [REQ-INT-004] Verify: `swift Benchmarks/check-report.swift docs/verification/001.md`
