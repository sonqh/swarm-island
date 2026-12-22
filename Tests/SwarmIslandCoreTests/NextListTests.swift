import Foundation
import SwarmIslandCore
import Testing

private func item(_ id: String, _ rank: NextRank, _ order: Double = 0) -> NextItem {
    NextItem(id: id, rank: rank, order: order)
}

struct NextListTests {
    private let now = Date(timeIntervalSinceReferenceDate: 0)

    private func ids(_ items: [NextItem]) -> [String] { NextList.pick(items).map(\.id) }

    // Covers: REQ-HOME-001
    @Test func eachRankComesBeforeTheNextOne() {
        let ranks: [NextRank] = [
            .meetingSoon, .request, .possibleRequest, .failedTask, .nextMeeting, .result,
        ]

        for (first, second) in zip(ranks, ranks.dropFirst()) {
            // The order and the ID speak for the wrong one.
            #expect(ids([item("a", second, 1), item("b", first, 2)]) == ["b", "a"], "\(first), \(second)")
        }
    }

    // Covers: SCN-HOME-001-1
    @Test func fourRequestsLeaveThePlaceOfTheMeeting() {
        let items = [
            item("task:4", .request, 40), item("meeting:m", .nextMeeting, 2400), item("task:2", .request, 20),
            item("task:1", .request, 10), item("task:3", .request, 30),
        ]

        #expect(ids(items) == ["task:1", "task:2", "meeting:m"])
    }

    // Covers: SCN-HOME-001-2
    @Test func aMeetingAboutToStartComesBeforeARequest() {
        #expect(
            ids([item("task:1", .request, 1), item("meeting:m", .meetingSoon, 119)]) == [
                "meeting:m", "task:1",
            ])
    }

    // Covers: REQ-HOME-001
    @Test func aMeetingInsideTheLimitKeepsItsPlace() {
        let items = [
            item("task:r", .result), item("meeting:m", .nextMeeting), item("task:q", .request),
            item("task:s", .result),
        ]

        #expect(ids(items) == ["task:q", "meeting:m", "task:r"])
    }

    // Covers: REQ-HOME-001
    @Test func aTieUsesTheID() {
        #expect(ids([item("task:b", .request, 5), item("task:a", .request, 5)]) == ["task:a", "task:b"])
    }

    // The order of a result is its negative end time.
    // Covers: REQ-HOME-001
    @Test func theNewestResultComesFirst() {
        #expect(
            ids([item("task:old", .result, -10), item("task:new", .result, -20)]) == ["task:new", "task:old"])
    }

    // Covers: SCN-HOME-001-3
    @Test func withoutCandidatesTheListIsEmpty() {
        #expect(ids([]).isEmpty)
    }

    // Covers: SCN-HOME-002-1
    @Test func aNewItemChangesNoRowOfAnOpenHome() {
        let pinned = [item("task:1", .request)]

        #expect(NextList.extended(pinned, with: pinned + [item("task:0", .request, -1)]) == pinned)
    }

    // Covers: SCN-HOME-002-3
    @Test(arguments: [NextRank.nextMeeting, .meetingSoon])
    func aMeetingThatArrivesGoesToTheEnd(rank: NextRank) {
        let pinned = [item("task:1", .request), item("task:2", .result)]
        let meeting = item("meeting:m", rank)

        #expect(NextList.extended(pinned, with: [meeting] + pinned) == pinned + [meeting])
        #expect(NextList.extended([], with: [meeting]) == [meeting])
    }

    // Covers: REQ-HOME-002
    @Test func aFullListOrOneWithAMeetingStaysAsItIs() {
        let full = [item("task:1", .request), item("task:2", .request), item("task:3", .request)]
        let withMeeting = [item("meeting:old", .nextMeeting)]
        let arrived = item("meeting:new", .meetingSoon)

        #expect(NextList.extended(full, with: full + [arrived]) == full)
        #expect(NextList.extended(withMeeting, with: [arrived]) == withMeeting)
    }

    // An item that ended keeps its row, because the candidates no longer contain it.
    // Covers: REQ-HOME-002
    @Test func anItemThatIsGoneKeepsItsRow() {
        let pinned = [item("task:1", .request), item("meeting:m", .nextMeeting)]

        #expect(NextList.extended(pinned, with: []) == pinned)
    }

    // Covers: REQ-HOME-002
    @Test(arguments: [IslandEvent.escape, .shortcut, .lostKeyboard, .locked, .displayChanged])
    func leavingHomeEmptiesTheList(event: IslandEvent) {
        var state = IslandState()
        _ = IslandReducer.reduce(&state, .clicked, now: now)
        state.next = [item("task:1", .request)]

        _ = IslandReducer.reduce(&state, event, now: now)

        #expect(state.presentation == .closed)
        #expect(state.next.isEmpty)
    }

    // Covers: REQ-HOME-002
    @Test func anEventThatKeepsHomeOpenKeepsTheList() {
        var state = IslandState()
        _ = IslandReducer.reduce(&state, .clicked, now: now)
        state.next = [item("task:1", .request)]

        _ = IslandReducer.reduce(&state, .clockChanged, now: now)

        #expect(state.next == [item("task:1", .request)])
    }
}
