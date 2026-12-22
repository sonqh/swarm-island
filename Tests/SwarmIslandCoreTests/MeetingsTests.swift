import Foundation
import SwarmIslandCore
import Testing

/// Seconds after 10:00.
private func ten(_ seconds: Double) -> Date { Date(timeIntervalSinceReferenceDate: 36_000 + seconds) }

private let link = JoinLink(service: "Zoom", url: URL(filePath: "/zoom"))

private func meeting(
    _ id: String, from start: Double, to end: Double, join: JoinLink? = link
) -> Meeting {
    Meeting(id: id, title: "Meeting \(id)", start: ten(start), end: ten(end), join: join)
}

struct MeetingsTests {
    private func state(_ meetings: Meeting..., at seconds: Double = 0) -> IslandState {
        var state = IslandState()
        send(.meetings(.read(.granted, meetings)), to: &state, at: seconds)
        return state
    }

    @discardableResult
    private func send(_ event: IslandEvent, to state: inout IslandState, at seconds: Double) -> [IslandEffect]
    {
        IslandReducer.reduce(&state, event, now: ten(seconds))
    }

    // Covers: REQ-MEET-003, REQ-HOME-002
    @Test func eachMeetingHasOneStage() {
        let a = meeting("a", from: 60, to: 1200)
        var state = state(a)
        #expect(state.glance.stage(of: a) == .upcoming)

        send(.deadline, to: &state, at: 60)
        #expect(state.glance.stage(of: a) == .started)

        send(.clicked, to: &state, at: 61)
        send(.meetings(.join("a")), to: &state, at: 62)
        #expect(state.glance.stage(of: a) == .joined)

        send(.deadline, to: &state, at: 1200)
        #expect(state.glance.stage(of: a) == .ended)
    }

    // Covers: REQ-MEET-003
    @Test func viewEventOpensTodayAndTheChoiceEndsThere() {
        var state = state(meeting("a", from: 60, to: 1200, join: nil))
        send(.meetings(.view("a")), to: &state, at: 1)
        #expect(state.presentation == .closed)

        send(.clicked, to: &state, at: 1)
        send(.meetings(.view("a")), to: &state, at: 2)
        #expect(state.presentation == .open(.today))
        #expect(state.viewedMeeting == "a")

        send(.back, to: &state, at: 3)
        #expect(state.presentation == .open(.home))
        #expect(state.viewedMeeting == nil)
    }

    // Covers: REQ-MEET-002, REQ-HOME-003
    @Test(arguments: [(-121.0, false), (-120, true), (0, true), (299, true), (300, false)])
    func aMeetingIsUrgentAroundItsStart(seconds: Double, isUrgent: Bool) {
        let a = meeting("a", from: 3600, to: 7200)

        let state = state(a, at: 3600 + seconds)

        #expect((state.glance.activity == .meeting(a)) == isUrgent)
        #expect(state.glance.next == a)
    }

    // Covers: SCN-MEET-002-1
    @Test func aStartedMeetingStaysNextForFiveMinutes() {
        let (a, b) = (meeting("a", from: 0, to: 3600), meeting("b", from: 2040, to: 5400))

        #expect(state(a, b, at: 240).glance.next == a)
        #expect(state(a, b, at: 299).glance.next == a)
        #expect(state(a, b, at: 300).glance.next == b)
        // Without another one the running meeting is still the answer.
        #expect(state(a, at: 300).glance.next == a)
    }

    // Covers: SCN-MEET-002-2
    @Test func aJoinedMeetingStaysNextUntilItsEndOrTheNextStart() {
        let (a, b) = (meeting("a", from: 0, to: 3600), meeting("b", from: 3000, to: 5400))
        var joined = state(a, b, at: 60)
        send(.meetings(.join("a")), to: &joined, at: 60)
        #expect(joined.joinedMeeting == "a")
        #expect(joined.glance.activity == nil)

        send(.deadline, to: &joined, at: 2879)
        #expect(joined.glance.next == a)
        send(.deadline, to: &joined, at: 2880)
        #expect(joined.glance.next == b)

        var alone = state(a, at: 60)
        send(.meetings(.join("a")), to: &alone, at: 60)
        send(.deadline, to: &alone, at: 3599)
        #expect(alone.glance.next == a)
        send(.deadline, to: &alone, at: 3600)
        #expect(alone.glance.next == nil)
        #expect(alone.joinedMeeting == nil)
    }

    // Covers: SCN-MEET-002-3
    @Test func meetingsWithTheSameStartUseTheSmallerID() {
        let (a, b) = (meeting("a", from: 600, to: 1200), meeting("b", from: 600, to: 1200))

        #expect(state(b, a).glance.next == a)
        #expect(state(b, a).meetings.count == 2)
    }

    // Covers: REQ-MEET-004
    @Test func eachChangeOfAMeetingHasItsDeadline() {
        var state = state(meeting("a", from: 600, to: 1200))

        var deadlines: [Double] = []
        while let next = IslandReducer.nextDeadline(state) {
            let seconds = next.timeIntervalSince(ten(0))
            deadlines.append(seconds)
            send(.deadline, to: &state, at: seconds)
        }

        #expect(deadlines == [480, 600, 900, 1200])
    }

    // Covers: SCN-MEET-004-1
    @Test func aMovedMeetingIsNotUrgentAtItsOldTime() {
        var state = state(meeting("a", from: 1800, to: 3600))
        #expect(IslandReducer.nextDeadline(state) == ten(1680))

        send(.meetings(.read(.granted, [meeting("a", from: 3600, to: 5400)])), to: &state, at: 60)

        #expect(IslandReducer.nextDeadline(state) == ten(3480))
        send(.deadline, to: &state, at: 1680)
        #expect(state.glance.activity == nil)
        #expect(state.glance.next?.start == ten(3600))
    }

    // Covers: SCN-RES-001-3
    @Test func threeWaitingOperationsShareOneDeadline() {
        var state = state(meeting("a", from: 600, to: 1200))
        send(.timer(.start(.focus, minutes: 1)), to: &state, at: 0)
        send(.pointerEntered, to: &state, at: 0)
        #expect(IslandReducer.nextDeadline(state) == ten(0.18))

        send(.pointerExited, to: &state, at: 0.1)
        #expect(IslandReducer.nextDeadline(state) == ten(60))
        send(.timer(.end), to: &state, at: 1)

        #expect(IslandReducer.nextDeadline(state) == ten(480))
    }

    // Covers: SCN-HOME-002-1, SCN-HOME-002-2
    @Test func theRowOfAnOpenHomeStaysWhenItsMeetingEnds() {
        let (a, b) = (meeting("a", from: 0, to: 3600), meeting("b", from: 3000, to: 5400))
        var state = state(a, b, at: 200)
        send(.clicked, to: &state, at: 200)
        #expect(state.next.map(\.id) == ["meeting:a"])

        send(.deadline, to: &state, at: 2880)
        #expect(state.next.map(\.id) == ["meeting:a"])
        #expect(state.glance.next == a)
        send(.deadline, to: &state, at: 3600)
        #expect(state.next.map(\.id) == ["meeting:a"])
        #expect(!state.glance.ahead.contains("a"))

        send(.escape, to: &state, at: 3601)
        send(.clicked, to: &state, at: 3602)
        #expect(state.next.map(\.id) == ["meeting:b"])
    }

    // Covers: SCN-HOME-002-3
    @Test func aMeetingThatArrivesWhileHomeIsOpenIsAdded() {
        var state = IslandState()
        send(.clicked, to: &state, at: 0)
        #expect(state.next.isEmpty)

        send(.meetings(.read(.granted, [meeting("a", from: 600, to: 1200)])), to: &state, at: 1)

        #expect(
            state.next == [
                NextItem(id: "meeting:a", rank: .nextMeeting, order: ten(600).timeIntervalSinceReferenceDate)
            ])
    }

    // Covers: SCN-HOME-001-2
    @Test func aMeetingAboutToStartHasTheFirstRank() {
        var state = state(meeting("a", from: 119, to: 1200))
        send(.clicked, to: &state, at: 0)

        #expect(state.next.first?.rank == .meetingSoon)
    }

    // Covers: REQ-MEET-003
    @Test func joinOpensTheLinkAndClosesTheIsland() {
        var state = state(meeting("a", from: 60, to: 1200), meeting("b", from: 90, to: 1200, join: nil))
        send(.clicked, to: &state, at: 0)

        #expect(send(.meetings(.join("b")), to: &state, at: 1).isEmpty)  // It has no link.
        #expect(state.presentation == .open(.home))
        #expect(send(.meetings(.join("gone")), to: &state, at: 1).isEmpty)
        let effects = send(.meetings(.join("a")), to: &state, at: 1)

        #expect(effects == [.returnKeyboard, .open(link.url)])
        #expect(state.presentation == .closed)
        #expect(state.joinedMeeting == "a")
    }
}
