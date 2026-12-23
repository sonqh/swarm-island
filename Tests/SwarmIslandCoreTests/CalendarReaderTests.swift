import Foundation
import SwarmIslandCore
import SwarmIslandTestSupport
import Testing

/// When the reducer lets the app read. The suite has the name of the reader so that one filter runs both.
@MainActor
struct CalendarReaderTests {
    private let time = FakeTime()

    @discardableResult
    private func send(_ event: IslandEvent, to state: inout IslandState) -> [IslandEffect] {
        IslandReducer.reduce(&state, event, now: time.now)
    }

    private func granted() -> IslandState {
        var state = IslandState()
        state.calendarAccess = .granted
        return state
    }

    // Covers: REQ-MEET-004
    @Test(arguments: [IslandEvent.meetings(.changed), .clockChanged])
    func aTriggerReadsOnce(event: IslandEvent) {
        var state = granted()

        #expect(send(event, to: &state) == [.readCalendar])
        send(.meetings(.read(.granted, [])), to: &state)

        #expect(IslandReducer.nextDeadline(state) == nil)
    }

    // The changes come 20 ms apart and each read is quick, so a flag during a read is not enough.
    // Covers: SCN-MEET-004-2
    @Test(arguments: [true, false])
    func aBurstOf50ChangesReadsTwice(readsAreQuick: Bool) {
        var state = granted()
        var reads = 0
        func count(_ effects: [IslandEffect]) {
            guard effects.contains(.readCalendar) else { return }
            reads += 1
            if readsAreQuick { send(.meetings(.read(.granted, [])), to: &state) }
        }

        for _ in 0..<50 {
            count(send(.meetings(.changed), to: &state))
            time.advance(by: .milliseconds(20))
        }
        #expect(reads == 1)
        time.advance(by: .seconds(1))
        if !readsAreQuick { count(send(.meetings(.read(.granted, [])), to: &state)) }
        count(send(.deadline, to: &state))
        #expect(reads == 2)

        send(.meetings(.read(.granted, [])), to: &state)
        #expect(IslandReducer.nextDeadline(state) == nil)
    }

    // Covers: SCN-MEET-004-2
    @Test func theSecondReadWaitsForTheDeadline() throws {
        var state = granted()
        let start = time.now
        send(.meetings(.changed), to: &state)
        send(.meetings(.read(.granted, [])), to: &state)

        #expect(send(.meetings(.changed), to: &state) == [])
        #expect(IslandReducer.nextDeadline(state) == start.addingTimeInterval(1))
        time.advance(by: .seconds(1))
        #expect(send(.deadline, to: &state) == [.readCalendar])
        #expect(IslandReducer.nextDeadline(state) == nil)
    }

    // Covers: REQ-MEET-004
    @Test func aClockThatGoesBackDoesNotHoldTheReadUp() {
        var state = granted()
        _ = IslandReducer.reduce(&state, .meetings(.changed), now: time.now.addingTimeInterval(3600))
        _ = IslandReducer.reduce(
            &state, .meetings(.read(.granted, [])), now: time.now.addingTimeInterval(3600))

        #expect(send(.clockChanged, to: &state) == [.readCalendar])
    }

    // Covers: SCN-MEET-004-1
    @Test func aMovedMeetingShowsItsNewTime() {
        let (before, after) = (time.now.addingTimeInterval(1800), time.now.addingTimeInterval(3600))
        func meeting(at start: Date) -> Meeting {
            Meeting(id: "\(start)", title: "Review", start: start, end: start.addingTimeInterval(1800))
        }
        var state = granted()
        send(.meetings(.read(.granted, [meeting(at: before)])), to: &state)

        send(.meetings(.changed), to: &state)
        send(.meetings(.read(.granted, [meeting(at: after)])), to: &state)
        time.advance(by: .seconds(28 * 60))
        send(.deadline, to: &state)

        #expect(state.glance.next == meeting(at: after))
        #expect(state.glance.activity == nil)
    }

    // Covers: REQ-MEET-001, REQ-UI-003
    @Test func aClickAsksMacOSAndTheAnswerReadsTheCalendar() {
        var state = IslandState()
        send(.clicked, to: &state)

        #expect(send(.meetings(.ask), to: &state) == [.askForCalendar])
        #expect(state.awaitingSystemPrompt)
        #expect(send(.lostKeyboard, to: &state) == [])
        #expect(send(.meetings(.ask), to: &state) == [])

        #expect(send(.promptClosed(returnsKeyboard: true), to: &state) == [.takeKeyboard])
        #expect(send(.meetings(.changed), to: &state) == [.readCalendar])
    }

    // Covers: SCN-MEET-001-1
    @Test func afterARefusalNothingAsksAgain() {
        var state = IslandState()
        send(.meetings(.read(.refused, [])), to: &state)
        send(.clicked, to: &state)

        #expect(send(.meetings(.ask), to: &state) == [])
        #expect(state.calendarAccess == .refused)
    }

    // The user can turn the access on in System Settings, and macOS sends no notification for that.
    // Covers: REQ-MEET-004
    @Test func homeChecksARefusedAccessAgain() {
        var state = IslandState()
        send(.meetings(.read(.refused, [])), to: &state)

        #expect(send(.clicked, to: &state) == [.takeKeyboard, .readCalendar])
        send(.meetings(.read(.granted, [])), to: &state)
        send(.escape, to: &state)

        #expect(send(.clicked, to: &state) == [.takeKeyboard])
    }

    // Covers: SCN-MEET-001-2
    @Test func onlyTheClickAsks() {
        var state = IslandState()

        for event in [IslandEvent.meetings(.changed), .clockChanged, .shortcut, .deadline] {
            #expect(!send(event, to: &state).contains(.askForCalendar))
        }
        send(.escape, to: &state)
        #expect(send(.meetings(.ask), to: &state) == [])
    }
}
