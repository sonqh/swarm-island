import Foundation
import SwarmIslandCore
import Testing

private func date(_ milliseconds: Int) -> Date {
    Date(timeIntervalSinceReferenceDate: Double(milliseconds) / 1000)
}

struct HudTests {
    private func state(with title: String, at milliseconds: Int = 0) -> IslandState {
        var state = IslandState()
        state.confirm(.done, title, "Plan.pdf", now: date(milliseconds))
        return state
    }

    private func send(_ event: IslandEvent, to state: inout IslandState, at milliseconds: Int) {
        _ = IslandReducer.reduce(&state, event, now: date(milliseconds))
    }

    // Covers: REQ-HOME-004
    @Test func aMessageStaysFor2400Milliseconds() {
        var state = state(with: "One")
        #expect(state.hud == Hud(symbol: .done, title: "One", detail: "Plan.pdf", until: date(2400)))
        #expect(IslandReducer.nextDeadline(state) == date(2400))

        send(.deadline, to: &state, at: 2399)
        #expect(state.hud != nil)
        send(.deadline, to: &state, at: 2400)

        #expect(state.hud == nil)
        #expect(IslandReducer.nextDeadline(state) == nil)
    }

    // Covers: SCN-HOME-004-1
    @Test func theSecondMessageReplacesTheFirstWithItsOwnTime() {
        var state = state(with: "One")

        state.confirm(.done, "Two", "", now: date(1000))

        #expect(state.hud?.title == "Two")
        send(.deadline, to: &state, at: 2400)
        #expect(state.hud?.title == "Two")
        send(.deadline, to: &state, at: 3399)
        #expect(state.hud?.title == "Two")
        send(.deadline, to: &state, at: 3400)
        #expect(state.hud == nil)
    }

    // Covers: SCN-HOME-004-2
    @Test func lockingEndsTheMessageForGood() {
        var state = state(with: "One")

        send(.locked, to: &state, at: 100)
        #expect(state.hud == nil)
        state.confirm(.done, "Two", "", now: date(200))
        #expect(state.hud == nil)

        send(.unlocked, to: &state, at: 300)
        #expect(state.hud == nil)
    }

    // Covers: REQ-HOME-004
    @Test func noMessageCoversAnOpenIsland() {
        var state = state(with: "One")

        send(.clicked, to: &state, at: 100)
        #expect(state.hud == nil)
        state.confirm(.done, "Two", "", now: date(200))
        #expect(state.hud == nil)

        send(.escape, to: &state, at: 300)
        #expect(state.hud == nil)
    }

    // Covers: REQ-HOME-004
    @Test func theEarlierOfTwoDeadlinesComesFirst() {
        var state = state(with: "One")

        send(.timer(.start(.focus, minutes: 1)), to: &state, at: 0)
        #expect(IslandReducer.nextDeadline(state) == date(2400))
        send(.deadline, to: &state, at: 2400)

        #expect(IslandReducer.nextDeadline(state) == date(60_000))
    }

    // After a drop the pointer is already on the island.
    // Covers: SCN-HOME-004-1
    @Test func aPointerOnTheIslandDoesNotReplaceTheMessage() {
        var state = state(with: "One")
        send(.pointerEntered, to: &state, at: 100)
        send(.deadline, to: &state, at: 280)
        #expect(Layout.mode(for: state) == .hud)

        var hovering = IslandState()
        send(.pointerEntered, to: &hovering, at: 0)
        hovering.confirm(.done, "One", "", now: date(100))
        send(.deadline, to: &hovering, at: 180)
        #expect(Layout.mode(for: hovering) == .hud)
    }

    // The user sets the clock back by an hour. The message must not stay for an hour.
    // Covers: REQ-HOME-004
    @Test func aClockThatGoesBackEndsTheMessage() {
        var state = state(with: "One")

        send(.clockChanged, to: &state, at: -3_600_000)

        #expect(state.hud == nil)
    }
}
