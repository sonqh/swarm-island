import Foundation
import SwarmIslandCore
import Testing

@testable import SwarmIslandApp

private func ten(_ minutes: Double) -> Date { Date(timeIntervalSinceReferenceDate: (600 + minutes) * 60) }

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct ActivityTests {
        private let clock = ClockFormat(locale: Locale(identifier: "en_US"), timeZone: .gmt)

        // The table of D4.
        // Covers: REQ-HOME-003
        @Test(arguments: [
            (
                FocusTimer.Kind.focus, FocusTimer.Phase.finished(at: ten(50)),
                ["checkmark", "Done", "Focus finished", "Start a break or dismiss"]
            ),
            (
                .breakTime, .finished(at: ten(50)),
                ["checkmark", "Done", "Break finished", "Dismiss when you are ready"]
            ),
            (
                .focus, .running(until: ten(50)),
                ["timer", "10:50", "Focus until 10:50\u{202F}AM", "25 min session"]
            ),
            (.custom, .paused(remaining: 724), ["pause.fill", "12:04", "Timer paused", "12:04 left"]),
        ])
        func aTimerHasItsTexts(kind: FocusTimer.Kind, phase: FocusTimer.Phase, texts: [String]) {
            let look = Activity.timer(FocusTimer(kind: kind, duration: 1500, phase: phase)).look(
                clock, isPrivate: false)

            #expect([look.symbol, look.value, look.title, look.detail] == texts)
        }

        // Covers: REQ-HOME-003
        @Test func aMeetingHasItsTexts() throws {
            var meeting = Meeting(id: "a", title: "Team catch-up", start: ten(30), end: ten(60))
            meeting.join = JoinLink(service: "Zoom", url: try #require(URL(string: "https://zoom.us/j/1")))
            let look = Activity.meeting(meeting).look(clock, isPrivate: false)

            #expect(
                [look.symbol, look.value, look.title, look.detail]
                    == ["calendar", "10:30", "Team catch-up", "10:30\u{202F}AM · Zoom"])
        }

        // Covers: REQ-HOME-003, SCN-HOME-003-2
        @Test func theClosedIslandWidensForATimerAndPeekNamesIt() async {
            let island = OpenIsland()
            defer { island.presenter.stop() }
            island.store.send(.timer(.start(.focus, minutes: 25)))
            island.store.send(.escape)
            await wait { island.panel.frame.width == 304 }
            #expect(island.panel.frame.width == 304)
            #expect(island.panel.frame.height == 32)

            island.store.send(.pointerEntered)
            island.time.advance(by: .milliseconds(180))
            await wait { island.texts.contains { $0.contains("25 min session") } }
            #expect(island.texts.contains { $0.contains("25 min session") })
            #expect(island.texts.contains { $0.contains("Click to open Home") })

            island.store.send(.timer(.end))
            island.store.send(.pointerExited)
            await wait { island.panel.frame.width == 200 }
            #expect(island.panel.frame.width == 200)
        }

        // Covers: REQ-TIMER-001
        @Test func homeShowsTheTimerAndDismissesAFinishedOne() async throws {
            let island = OpenIsland()
            defer { island.presenter.stop() }
            await wait { island.texts.contains("Timer, Off") }
            #expect(island.texts.contains("Timer, Off"))

            island.store.send(.timer(.start(.focus, minutes: 25)))
            island.time.advance(by: .seconds(1500))
            await wait { island.texts.contains("Focus timer finished") }
            #expect(island.texts.contains("Timer, Finished"))
            #expect(island.texts.contains("Start break"))
            #expect(island.texts.contains("Dismiss"))

            // The timer that ends moves nothing, so the first tile still has the keyboard.
            try island.press(" ", code: 49)
            await wait { island.store.state.presentation == .open(.shelf) }
            #expect(island.store.state.presentation == .open(.shelf))
        }
    }
}
