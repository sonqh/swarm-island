import CoreGraphics
import Foundation
import SwarmIslandCore
import Testing

/// Minutes after 10:00.
private func ten(_ minutes: Double) -> Date { Date(timeIntervalSinceReferenceDate: (600 + minutes) * 60) }

private let catchUp = Meeting(id: "a", title: "Team catch-up", start: ten(30), end: ten(60))

struct ActivityTests {
    private func state(
        timer phase: FocusTimer.Phase? = nil, meetings: [Meeting] = [], joined: String? = nil,
        choice: IslandSettings.ClosedIsland = .automatic, at now: Date = ten(0)
    ) -> IslandState {
        var state = IslandState()
        state.timer = phase.map { FocusTimer(kind: .focus, duration: 1500, phase: $0) }
        state.meetings = meetings
        state.joinedMeeting = joined
        state.settings.closedIsland = choice
        _ = IslandReducer.reduce(&state, .deadline, now: now)
        return state
    }

    // Covers: SCN-HOME-003-1
    @Test(arguments: [(27.98, false), (28, true), (30, true), (34.99, true), (35, false)])
    func aMeetingReplacesTheTimerAroundItsStart(minutes: Double, showsMeeting: Bool) throws {
        let state = state(timer: .running(until: ten(50)), meetings: [catchUp], at: ten(minutes))

        #expect(
            state.glance.activity == (showsMeeting ? .meeting(catchUp) : .timer(try #require(state.timer))))
    }

    // Covers: SCN-HOME-003-1
    @Test func aJoinedMeetingLeavesTheIslandToTheTimer() throws {
        let state = state(
            timer: .running(until: ten(50)), meetings: [catchUp], joined: "a", at: ten(31))

        #expect(state.glance.activity == .timer(try #require(state.timer)))
    }

    // Covers: REQ-HOME-003
    @Test func aFinishedTimerComesBeforeAMeeting() throws {
        let state = state(timer: .finished(at: ten(29)), meetings: [catchUp], at: ten(29))

        #expect(state.glance.activity == .timer(try #require(state.timer)))
    }

    // Covers: REQ-HOME-003
    @Test func aChoiceWinsWhileItsActivityExists() throws {
        let timer = FocusTimer.Phase.running(until: ten(50))

        var state = state(timer: timer, meetings: [catchUp], choice: .timer, at: ten(29))
        #expect(state.glance.activity == .timer(try #require(state.timer)))
        #expect(state.glance.also == catchUp)

        state = self.state(timer: timer, meetings: [catchUp], choice: .meeting)
        #expect(state.glance.activity == .meeting(catchUp))
        #expect(state.glance.also == nil)

        state = self.state(meetings: [catchUp], choice: .timer, at: ten(29))
        #expect(state.glance.activity == .meeting(catchUp))

        state = self.state(timer: timer, choice: .music)
        #expect(state.glance.activity == .timer(try #require(state.timer)))
    }

    // Covers: SCN-HOME-003-2
    @Test func withoutAnActivityTheIslandIsAsLargeAsTheCamera() {
        let state = state(meetings: [catchUp])

        #expect(state.glance.activity == nil)
        #expect(state.glance.next == catchUp)
        #expect(Layout.mode(for: state) == .idle)
    }

    // Covers: REQ-HOME-003
    @Test func anActivityMakesTheClosedIslandWider() {
        var state = state(timer: .paused(remaining: 724))
        #expect(Layout.mode(for: state) == .compact)

        state.hud = Hud(symbol: .done, title: "", detail: "", until: ten(1))
        #expect(Layout.mode(for: state) == .hud)
        state.hud = nil
        _ = IslandReducer.reduce(&state, .timer(.end), now: ten(1))
        #expect(Layout.mode(for: state) == .idle)
    }

    // Covers: REQ-HOME-003
    @Test func aMeetingThatEndedIsGone() {
        let state = state(meetings: [catchUp], choice: .meeting, at: ten(60))

        #expect(state.glance == Glance())
    }

    // The widths of D3: 98 points for a tile, or 132 with Larger text.
    // Covers: REQ-HOME-001
    @Test(arguments: [(2, false, 2), (4, false, 4), (4, true, 2), (3, true, 3)])
    func theTilesUseOneRowWhenTheyFit(count: Int, largerText: Bool, columns: Int) {
        #expect(Layout.tileColumns(count: count, largerText: largerText) == columns)
    }
}
