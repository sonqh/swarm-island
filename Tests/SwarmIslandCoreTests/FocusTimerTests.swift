import Foundation
import SwarmIslandCore
import Testing

private func date(_ minutes: Double) -> Date { Date(timeIntervalSinceReferenceDate: minutes * 60) }

struct FocusTimerTests {
    @discardableResult
    private func send(_ event: IslandEvent, to state: inout IslandState, at minutes: Double) -> [IslandEffect]
    {
        IslandReducer.reduce(&state, event, now: date(minutes))
    }

    private func started(_ kind: FocusTimer.Kind = .focus, minutes: Int = 25) -> IslandState {
        var state = IslandState()
        send(.timer(.start(kind, minutes: minutes)), to: &state, at: 0)
        return state
    }

    // Covers: REQ-TIMER-001
    @Test func aStartedTimerHasOneDeadline() {
        let state = started()

        #expect(
            state.timer == FocusTimer(kind: .focus, duration: 1500, phase: .running(until: date(25))))
        #expect(IslandReducer.nextDeadline(state) == date(25))
    }

    // Covers: REQ-TIMER-003
    @Test(arguments: [0, 181, -1])
    func aTimeOutsideTheRangeStartsNothing(minutes: Int) {
        #expect(started(.custom, minutes: minutes).timer == nil)
    }

    // Covers: REQ-TIMER-003
    @Test(arguments: [1, 180])
    func bothLimitsStart(minutes: Int) {
        #expect(started(.custom, minutes: minutes).timer?.phase == .running(until: date(Double(minutes))))
    }

    // Covers: SCN-TIMER-001-1
    @Test func aPausedTimerKeepsItsTime() {
        var state = started()

        send(.timer(.pause), to: &state, at: 15)
        #expect(state.timer?.phase == .paused(remaining: 600))
        #expect(IslandReducer.nextDeadline(state) == nil)
        send(.timer(.pause), to: &state, at: 20)
        #expect(state.timer?.phase == .paused(remaining: 600))

        send(.timer(.resume), to: &state, at: 75)
        #expect(state.timer?.phase == .running(until: date(85)))
        send(.timer(.resume), to: &state, at: 80)
        #expect(state.timer?.phase == .running(until: date(85)))
    }

    // Covers: SCN-TIMER-001-2
    @Test func undoContinuesToTheSameEnd() {
        var state = started()

        send(.timer(.end), to: &state, at: 10)
        #expect(state.timer == nil)
        #expect(state.endedTimer != nil)
        #expect(IslandReducer.nextDeadline(state) == nil)
        send(.timer(.undoEnd), to: &state, at: 24)

        #expect(state.timer?.phase == .running(until: date(25)))
        #expect(state.endedTimer == nil)
    }

    // Covers: SCN-TIMER-001-3
    @Test(arguments: [25.0, 40.0])
    func aLateUndoStartsNothing(minutes: Double) {
        var state = started()

        send(.timer(.end), to: &state, at: 10)
        #expect(state.endedTimer?.isTooLate == false)
        send(.timer(.undoEnd), to: &state, at: minutes)

        #expect(state.timer == nil)
        #expect(state.endedTimer?.isTooLate == true)
    }

    // Covers: REQ-TIMER-001
    @Test func undoOfAPausedTimerIsNeverLate() {
        var state = started()
        send(.timer(.pause), to: &state, at: 15)

        send(.timer(.end), to: &state, at: 16)
        send(.timer(.undoEnd), to: &state, at: 500)

        #expect(state.timer?.phase == .paused(remaining: 600))
    }

    // Covers: REQ-TIMER-001
    @Test func aNewStartForgetsTheEndedTimer() {
        var state = started()
        send(.timer(.end), to: &state, at: 10)

        send(.timer(.start(.breakTime, minutes: 5)), to: &state, at: 11)
        #expect(state.endedTimer == nil)
        send(.timer(.undoEnd), to: &state, at: 12)

        #expect(state.timer?.kind == .breakTime)
    }

    // Covers: SCN-TIMER-002-1
    @Test func aTimerThatEndsDuringSleepKeepsItsEnd() {
        var state = started()

        let effects = send(.deadline, to: &state, at: 45)

        #expect(state.timer?.phase == .finished(at: date(25)))
        #expect(effects == [.announce("Focus timer finished")])
    }

    // Covers: REQ-TIMER-001
    @Test func aTimerFinishesOnce() {
        var state = started()

        #expect(send(.deadline, to: &state, at: 24.99) == [])
        #expect(send(.deadline, to: &state, at: 25) == [.announce("Focus timer finished")])
        #expect(send(.deadline, to: &state, at: 25) == [])
        #expect(send(.clockChanged, to: &state, at: 10) == [])
        #expect(state.timer?.phase == .finished(at: date(25)))
        #expect(IslandReducer.nextDeadline(state) == nil)
    }

    // The end arrives with an event that has its own effect.
    // Covers: REQ-TIMER-002
    @Test func anyEventAfterTheEndFinishesTheTimer() {
        var state = started(.breakTime, minutes: 5)

        let effects = send(.clicked, to: &state, at: 6)

        #expect(effects == [.announce("Break timer finished"), .takeKeyboard])
    }

    // Covers: REQ-TIMER-001
    @Test func aFinishedTimerIsDismissedOrFollowedByABreak() {
        var state = started()
        send(.timer(.dismiss), to: &state, at: 1)
        #expect(state.timer != nil)  // Only a finished timer can be dismissed.
        send(.deadline, to: &state, at: 25)
        var dismissed = state

        send(.timer(.dismiss), to: &dismissed, at: 26)
        #expect(dismissed.timer == nil)
        #expect(dismissed.endedTimer == nil)

        send(.timer(.start(.breakTime, minutes: 5)), to: &state, at: 26)
        #expect(
            state.timer == FocusTimer(kind: .breakTime, duration: 300, phase: .running(until: date(31))))
    }

    // Covers: REQ-TIMER-002
    @Test func aLockedScreenDoesNotStopTheTimer() {
        var state = started()

        send(.locked, to: &state, at: 5)
        send(.deadline, to: &state, at: 25)

        #expect(state.timer?.phase == .finished(at: date(25)))
    }
}
