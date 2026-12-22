import Foundation
import SwarmIslandCore
import Testing

@testable import SwarmIslandApp

private func minutes(_ text: String) -> TimerMinutes {
    var minutes = TimerMinutes()
    minutes.text = text
    return minutes
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct TimerViewTests {
        // Covers: SCN-TIMER-003-1
        @Test(arguments: ["0", "181", "1.5", "a", "", "-5", "+5", "1e2", "٣"])
        func anythingElseThanWholeMinutesInTheRangeIsRefused(text: String) {
            #expect(minutes(text).value == nil)
        }

        // Covers: REQ-TIMER-003
        @Test(arguments: [("1", 1), ("15", 15), ("180", 180), (" 25 ", 25)])
        func wholeMinutesInTheRangeAreAccepted(text: String, value: Int) {
            #expect(minutes(text).value == value)
        }

        // Covers: REQ-TIMER-003
        @Test func theButtonsMoveBy5AndStopAtTheLimits() {
            var value = minutes("8")
            value.stepDown()
            #expect(value.text == "5")
            #expect(!value.canStepDown)

            value = minutes("177")
            value.stepUp()
            #expect(value.text == "180")
            #expect(!value.canStepUp)
            #expect(value.canStepDown)

            value = minutes("a")
            #expect(!value.canStepDown)
            value.stepUp()
            #expect(value.text == "5")
        }

        // The narrow space before AM comes from the locale.
        // Covers: REQ-TIMER-001
        @Test(arguments: [("en_US", "10:50\u{202F}AM"), ("en_GB", "10:50"), ("de_DE", "10:50")])
        func theTextOfEachStateUsesTheHourCycleOfTheUser(locale: String, time: String) throws {
            let clock = ClockFormat(
                locale: Locale(identifier: locale), timeZone: try #require(TimeZone(identifier: "UTC")))
            let end = Date(timeIntervalSinceReferenceDate: 10 * 3600 + 50 * 60)
            func detail(_ phase: FocusTimer.Phase) -> String {
                FocusTimer(kind: .focus, duration: 1500, phase: phase).detail(clock)
            }

            #expect(detail(.running(until: end)) == "Ends at \(time)")
            #expect(detail(.finished(at: end)) == "Finished at \(time)")
            #expect(detail(.paused(remaining: 600)) == "Paused")
        }

        // Covers: REQ-TIMER-001
        @Test func returnStartsTheFirstPreset() async throws {
            let harness = OpenIsland()
            defer { harness.presenter.stop() }
            await harness.show(.timer)

            try harness.press("\r", code: 36)
            await wait { harness.store.state.timer != nil }

            #expect(harness.store.state.timer?.kind == .focus)
            #expect(harness.store.state.timer?.duration == 1500)
            #expect(harness.store.state.presentation == .open(.timer))
        }

        // The field has the keyboard and its number is selected, so typing replaces it.
        // Covers: REQ-TIMER-003
        @Test func typingAndReturnStartACustomTimer() async throws {
            let harness = OpenIsland()
            defer { harness.presenter.stop() }
            await harness.show(.customTimer)

            try harness.press("4", code: 21)
            try harness.press("0", code: 29)
            await wait(until: { false }, turns: 10)
            try harness.press("\r", code: 36)
            await wait { harness.store.state.timer != nil }

            #expect(harness.store.state.timer?.kind == .custom)
            #expect(harness.store.state.timer?.duration == 2400)
            #expect(harness.store.state.presentation == .open(.timer))
        }

        // Covers: SCN-TIMER-003-1
        @Test func returnDoesNotStartARefusedNumber() async throws {
            let harness = OpenIsland()
            defer { harness.presenter.stop() }
            await harness.show(.customTimer)

            try harness.press("0", code: 29)
            await wait(until: { false }, turns: 10)
            try harness.press("\r", code: 36)
            await wait(until: { false }, turns: 10)

            #expect(harness.store.state.timer == nil)
            #expect(harness.store.state.presentation == .open(.customTimer))
        }

        // Covers: REQ-TIMER-003
        @Test func escapeLeavesTheFormBeforeTheIsland() async throws {
            let harness = OpenIsland()
            defer { harness.presenter.stop() }
            await harness.show(.customTimer)

            try harness.press("\u{1b}", code: 53)
            #expect(harness.store.state.presentation == .open(.timer))
            #expect(harness.panel.isKeyWindow)
            try harness.press("\u{1b}", code: 53)

            #expect(harness.store.state.presentation == .closed)
        }
    }
}
