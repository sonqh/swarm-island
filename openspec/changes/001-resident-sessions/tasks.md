## 1. M0 Integration feasibility

- [ ] 1.1 Run an isolated live probe with Claude Code, Codex and tmux. Record live attention, exact focus, refusals, overhead and cleanup per binding. Add a checker and redacted results in `docs/verification/001-providers.md`. [REQ-INT-001] [REQ-INT-003] Verify: `bash Benchmarks/probe.sh --check docs/verification/001-providers.md`
- [ ] 1.2 Derive synthetic fixtures for both providers and record the contract review. Cover missing IDs and late events. Require live evidence of an exact return and safe refusals for each claimed binding. [REQ-INT-001] [REQ-INT-002] [REQ-INT-003] Verify: `bash Benchmarks/probe.sh --check-fixtures Tests/Fixtures`

## 2. M1 Core runtime

- [ ] 2.1 Create `Package.swift` and SwarmIslandCore. Count lifecycle effects with a fake clock in `Tests/SwarmIslandCoreTests/IdleTests.swift`. [REQ-RES-001] Verify: `swift test --filter IdleTests`
- [ ] 2.2 Bound the registry, queues, requests and markers. Test ordinary and reserved capacity, saturation and release. [REQ-RES-002] [REQ-RES-004] Verify: `swift test --filter CapacityTests`
- [ ] 2.3 Implement identity and independent state transitions. Replay overlapping IDs, child completion and compaction. [REQ-SES-001] [REQ-SES-005] Verify: `swift test --filter SessionTests`
- [ ] 2.4 Test waiting order, stale actions, clearing, sequence gaps and all 24 request permutations. [REQ-SES-002] [REQ-SES-004] [REQ-SES-005] Verify: `swift test --filter QueueTests`
- [ ] 2.5 Add SwarmIslandAgents and SwarmIslandHook. Test real socket admission, untrusted peers, EOF, cancellation, deadlines, missing listener, privacy and partial frames. [REQ-SES-003] [REQ-SES-005] [REQ-RES-002] [REQ-RES-004] Verify: `swift test --filter TransportTests`
- [ ] 2.6 Map both provider fixtures. Enforce source guarantees, version gates, snapshots and lost streams. [REQ-INT-002] [REQ-SES-004] [REQ-SES-005] Verify: `swift test --filter AdapterTests`

## 3. M2 Native experience

- [ ] 3.1 Add SwarmIslandSystem and SwarmIslandApp. Bind the menu bar and keyboard selection to a trusted destination. Test missing request IDs, session replacement and ambiguous targets. [REQ-INT-003] [REQ-UI-002] [REQ-UI-004] Verify: `swift test --filter SelectionTests`
- [ ] 3.2 Add the notch panel. Test dwell, focus, separate counts, stable selection and cancellation. [REQ-UI-001] [REQ-UI-002] [REQ-UI-004] [REQ-RES-001] Verify: `swift test --filter PanelTests`
- [ ] 3.3 Test display rebinding, lock, private mode, accessibility and observer teardown. [REQ-UI-003] [REQ-RES-001] Verify: `swift test --filter DisplayTests`
- [ ] 3.4 Test provider setup, repeated installation, revocation, conflict handling and safe removal. [REQ-INT-002] [REQ-INT-004] Verify: `swift test --filter ConfigurationTests`

## 4. M3 Daily use

- [ ] 4.1 Build the Release app and helper. Replay the two session journey and reject incomplete traces or lost requests. [REQ-RES-003] [REQ-RES-005] [REQ-UI-004] Verify: `bash Benchmarks/run.sh --suite smoke`
- [ ] 4.2 Run `bash Benchmarks/run.sh --suite release` separately on a Mac. Record A through E and the navigation trial before closing. [REQ-RES-003] [REQ-RES-005] [REQ-UI-004] [REQ-INT-004] Verify: `swift Benchmarks/check-report.swift docs/verification/001.md`
