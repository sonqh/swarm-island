import Foundation
import SwarmIslandCore
import SwarmIslandTestSupport
import Testing

@testable import SwarmIslandApp

@MainActor
private final class Harness {
    let time = FakeTime()
    var effects: [IslandEffect] = []
    var onEffect: (IslandEffect) -> Void = { _ in }
    private(set) lazy var store = IslandStore(state: IslandState(), time: time, scheduler: time) {
        [unowned self] in
        effects.append($0)
        onEffect($0)
    }
}

@MainActor
struct StoreTests {
    // Covers: REQ-RES-001
    @Test func anEventReducesRunsTheEffectsAndCounts() {
        let harness = Harness()

        harness.store.send(.clicked)

        #expect(harness.store.state.presentation == .open(.home))
        #expect(harness.effects == [.takeKeyboard])
        #expect(harness.store.work == WorkCounter(deadlinesSet: 0, effectsRun: 1, stateAssignments: 1))
    }

    // Covers: REQ-RES-001
    @Test func anEventThatChangesNothingDoesNotAssignTheState() {
        let harness = Harness()

        harness.store.send(.escape)

        #expect(harness.store.work == WorkCounter())
    }

    // Covers: REQ-RES-001
    @Test func theStoreSetsTheDeadlineAndSendsItWhenDue() {
        let harness = Harness()

        harness.store.send(.pointerEntered)
        harness.time.advance(by: .milliseconds(179))
        #expect(harness.store.state.presentation == .closed)
        harness.time.advance(by: .milliseconds(1))

        #expect(harness.store.state.presentation == .peek)
        #expect(harness.store.work.deadlinesSet == 1)
    }

    // Covers: REQ-RES-001
    @Test func aCancelledDeadlineNeverArrives() {
        let harness = Harness()

        harness.store.send(.pointerEntered)
        harness.store.send(.pointerExited)
        let before = harness.store.work
        harness.time.advance(by: .seconds(1))

        #expect(harness.store.state.presentation == .closed)
        #expect(harness.store.work == before)
    }

    // An effect can call back at once, as a window does when it loses the keyboard.
    // Covers: REQ-RES-001
    @Test func anEffectMaySendAnotherEvent() {
        let harness = Harness()
        harness.onEffect = { [unowned harness] effect in
            if effect == .returnKeyboard { harness.store.send(.pointerEntered) }
        }
        harness.store.send(.clicked)

        harness.store.send(.escape)
        harness.time.advance(by: .seconds(1))

        #expect(harness.store.state.presentation == .peek)
    }

    // Covers: SCN-RES-001-1
    @Test func theCountersStayStillFor30MinutesAfter1000Cycles() {
        let harness = Harness()
        for _ in 1...1000 {
            harness.store.send(.pointerEntered)
            harness.time.advance(by: .milliseconds(180))
            harness.store.send(.clicked)
            harness.store.send(.escape)
            harness.store.send(.pointerExited)
        }
        let before = harness.store.work
        #expect(before.deadlinesSet == 1000)
        #expect(before.effectsRun == 2000)

        harness.time.advance(by: .seconds(30 * 60))

        #expect(harness.store.work == before)
        #expect(harness.effects.count == 2000)
    }

    // Covers: SCN-TIMER-002-2
    @Test func aRunningTimerChangesTheStateOnlyAtItsStartAndItsEnd() {
        let harness = Harness()

        harness.store.send(.timer(.start(.focus, minutes: 25)))
        harness.time.advance(by: .seconds(25 * 60 - 1))
        #expect(harness.store.work == WorkCounter(deadlinesSet: 1, effectsRun: 0, stateAssignments: 1))
        harness.time.advance(by: .seconds(60 * 60))

        #expect(harness.store.work == WorkCounter(deadlinesSet: 1, effectsRun: 1, stateAssignments: 2))
        #expect(harness.effects == [.announce("Focus timer finished")])
    }
}
