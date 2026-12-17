## 1. Runtime

- [ ] 1.1 Create `Package.swift` and the core target. Test the event lifecycle with a fake clock and counting event source in `Tests/TurnPerchCoreTests/IdleTests.swift`. [REQ-RES-001] Verify: `swift test --filter IdleTests`
- [ ] 1.2 Enforce the registry, queue and ID ring limits. Exercise saturation and release in `Tests/TurnPerchCoreTests/CapacityTests.swift`. [REQ-RES-002] Verify: `swift test --filter CapacityTests`

## 2. Sessions

- [ ] 2.1 Implement the reducer with two workspaces and seeded event replay in `Tests/TurnPerchCoreTests/SessionTests.swift`. [REQ-SES-001] Verify: `swift test --filter SessionTests`
- [ ] 2.2 Select the oldest wait and handle gaps. Include stale resume and clear cases in `Tests/TurnPerchCoreTests/QueueTests.swift`. [REQ-SES-002] Verify: `swift test --filter QueueTests`
- [ ] 2.3 Add the transport and helper targets. Test a real local endpoint, malformed frames, a missing listener and redaction in `Tests/TurnPerchAgentsTests/TransportTests.swift`. [REQ-SES-003] [REQ-RES-002] Verify: `swift test --filter TransportTests`

## 3. Interaction

- [ ] 3.1 Add the app and system targets. Test panel dwell, focus and cancellation in `Tests/TurnPerchAppTests/PanelTests.swift`. [REQ-UI-001] [REQ-RES-001] Verify: `swift test --filter PanelTests`
- [ ] 3.2 Route keyboard selection to a unique session. Exercise missing and ambiguous targets in `Tests/TurnPerchAppTests/SelectionTests.swift`. [REQ-UI-002] Verify: `swift test --filter SelectionTests`
- [ ] 3.3 Rebind displays, handle lock and respect accessibility settings. Test lifecycle and top edge behavior in `Tests/TurnPerchSystemTests/DisplayTests.swift`. [REQ-UI-003] Verify: `swift test --filter DisplayTests`

## 4. Integration

- [ ] 4.1 Build the Release app and helper in `Benchmarks/run.sh`. Replay the visible two session journey, count work and reject an incomplete trace fixture. [REQ-RES-003] [REQ-UI-001] [REQ-SES-002] Verify: `bash Benchmarks/run.sh --suite smoke`
- [ ] 4.2 Collect the external device suite before closing this task. Add the redacted `docs/verification/001.md` and verify the complete report using `Benchmarks/check-report.swift`. [REQ-RES-003] Verify: `swift Benchmarks/check-report.swift docs/verification/001.md`
