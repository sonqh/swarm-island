import AppKit
import SwarmIslandCore
import Testing

@testable import SwarmIslandApp

extension WindowTests {
    @MainActor @Suite(.serialized)
    final class MeetingViewTests {
        private static let zoom = JoinLink(service: "Zoom", url: URL(filePath: "/zoom"))

        private let clock = ClockFormat()
        private var island = OpenIsland()
        private var opened: [URL] = []

        init() { watch() }

        isolated deinit { island.presenter.stop() }

        private func watch() {
            island.presenter.openURL = { [weak self] in self?.opened.append($0) }
        }

        /// Opens Home before macOS asked for the calendar.
        private func openUndecided() {
            island.presenter.stop()
            island = OpenIsland(calendar: .undecided)
            watch()
        }

        /// Minutes after the start of the test.
        private func date(_ minutes: Double) -> Date {
            Date(timeIntervalSinceReferenceDate: minutes * 60)
        }

        private func meeting(
            _ title: String, from start: Double, to end: Double, place: String? = nil, join: JoinLink? = zoom
        ) -> Meeting {
            Meeting(id: title, title: title, start: date(start), end: date(end), place: place, join: join)
        }

        private func show(_ meetings: Meeting..., reopens: Bool = true) async {
            island.store.send(.meetings(.read(.granted, meetings)))
            if reopens {
                island.store.send(.escape)
                island.store.send(.clicked)
            }
            await wait(until: { false }, turns: 30)
        }

        private func shows(_ text: String) -> Bool { island.texts.contains { $0.contains(text) } }

        // Covers: REQ-MEET-001, REQ-UI-006
        @Test func theFirstControlAsksForTheCalendar() async throws {
            openUndecided()
            await wait { shows("See your next meeting here") }
            #expect(shows("Meetings"))
            #expect(shows("See your next meeting here"))
            #expect(shows("Nothing needs you"))

            try island.press(" ", code: 49)

            await wait { island.store.state.awaitingSystemPrompt }
            #expect(island.store.state.awaitingSystemPrompt)
        }

        // Covers: SCN-MEET-001-1
        @Test func arefusalNamesThePlaceInSystemSettings() async {
            island.store.send(.meetings(.read(.refused, [])))
            await wait { shows("Calendar access is off") }

            #expect(shows("Calendar access is off"))
            #expect(shows("Turn it on in System Settings › Privacy & Security › Calendars."))
            #expect(island.isEnabled("Show meetings") == nil)
        }

        // Covers: REQ-MEET-001
        @Test func aCalendarWithoutMeetingsSaysSo() async {
            await wait { shows("Nothing needs you") }

            #expect(shows("Nothing needs you"))
            #expect(shows("No meetings today or tomorrow"))
            #expect(island.texts.contains("Today, No meetings"))
        }

        // Covers: REQ-MEET-003
        @Test func joinOpensTheLinkAndTheRowOffersRejoin() async throws {
            await show(meeting("Review", from: 30, to: 60))
            #expect(shows("Review"))
            #expect(shows("\(clock.time(date(30))) · Zoom"))
            #expect(!shows("Nothing needs you"))
            #expect(island.isEnabled("Join Review") == true)

            // The first control of Home has the keyboard.
            try island.press("\r", code: 36)
            await wait { !opened.isEmpty }
            #expect(opened == [Self.zoom.url])
            #expect(island.store.state.presentation == .closed)

            island.store.send(.clicked)
            await wait { shows("In meeting · Zoom") }
            #expect(shows("In meeting · Zoom"))
            #expect(island.isEnabled("Rejoin Review") == true)
        }

        // Covers: SCN-HOME-002-2, REQ-HOME-002
        @Test func theRowFollowsTheMeetingUntilItsEnd() async throws {
            await show(meeting("Review", from: 30, to: 60))

            island.time.advance(by: .seconds(1800))
            await wait { shows("Started") }
            #expect(shows("Started \(clock.time(date(30))) · Zoom"))
            #expect(island.isEnabled("Join Review") == true)

            island.time.advance(by: .seconds(1800))
            await wait { shows("Ended") }
            #expect(shows("Review"))
            #expect(shows("Ended"))
            #expect(island.isEnabled("Join Review") == nil)

            // The button that had the keyboard is gone, so the first tile takes it in a later turn.
            await wait(until: { false }, turns: 10)
            try island.press(" ", code: 49)
            await wait { island.store.state.presentation == .open(.shelf) }
            #expect(island.store.state.presentation == .open(.shelf))
        }

        // Covers: REQ-HOME-002
        @Test func aMeetingThatLeavesTheCalendarKeepsItsRow() async {
            await show(meeting("Review", from: 30, to: 60))

            await show(reopens: false)

            #expect(island.texts.contains("Meeting, Ended"))
            #expect(island.isEnabled("Join Review") == nil)
        }

        // The user can press Return on the tile at the moment when the meeting arrives.
        // Covers: SCN-HOME-002-3, REQ-UI-006
        @Test func aMeetingThatArrivesLaterTakesNoKeyboard() async throws {
            await wait { shows("Nothing needs you") }

            await show(meeting("Review", from: 30, to: 60), reopens: false)
            #expect(island.isEnabled("Join Review") == true)
            try island.press("\r", code: 36)

            await wait { island.store.state.presentation == .open(.shelf) }
            #expect(island.store.state.presentation == .open(.shelf))
            #expect(opened.isEmpty)
        }

        // Covers: REQ-UI-006
        @Test func theEndOfAMeetingLeavesTheKeyboardOnAnotherControl() async throws {
            await show(meeting("Review", from: 30, to: 60))
            try island.press("\t", code: 48)
            try island.press("\t", code: 48)
            await wait(until: { false }, turns: 10)

            island.time.advance(by: .seconds(3600))
            await wait { shows("Ended") }
            await wait(until: { false }, turns: 10)
            try island.press(" ", code: 49)

            await wait { island.store.state.presentation == .open(.timer) }
            #expect(island.store.state.presentation == .open(.timer))
        }

        // Return was meant for View event.
        // Covers: REQ-UI-006, REQ-MEET-003
        @Test func aLinkThatArrivesLaterTakesNoKeyboard() async throws {
            await show(meeting("Review", from: 30, to: 60, join: nil))

            await show(meeting("Review", from: 30, to: 60), reopens: false)
            #expect(island.isEnabled("Join Review") == true)
            try island.press("\r", code: 36)

            await wait { island.store.state.presentation == .open(.shelf) }
            #expect(island.store.state.presentation == .open(.shelf))
            #expect(opened.isEmpty)
        }

        // Covers: REQ-UI-006, REQ-MEET-003
        @Test func theFirstJoinOfTodayHasTheKeyboard() async throws {
            await show(meeting("Review", from: 30, to: 60))
            await island.show(.today)

            try island.press("\r", code: 36)

            await wait { !opened.isEmpty }
            #expect(opened == [Self.zoom.url])
        }

        // Covers: REQ-UI-006, REQ-MEET-003
        @Test func viewEventLeavesTheKeyboardOffAnotherMeeting() async throws {
            island.time.advance(by: .seconds(600))
            await show(meeting("Planning", from: 0, to: 60), meeting("Review", from: 30, to: 60, join: nil))
            #expect(island.isEnabled("View event Review") == true)
            island.store.send(.meetings(.view("Review")))
            await wait { shows("No meeting link") }
            await wait(until: { false }, turns: 10)

            try island.press("\r", code: 36)

            await wait { island.store.state.presentation == .open(.home) }
            #expect(island.store.state.presentation == .open(.home))
            #expect(opened.isEmpty)
        }

        // Covers: REQ-UI-006, REQ-MEET-003
        @Test func aMeetingThatArrivesOnTodayTakesNoKeyboard() async throws {
            await island.show(.today)

            await show(meeting("Review", from: 30, to: 60), reopens: false)
            #expect(island.isEnabled("Join Review") == true)
            try island.press("\r", code: 36)

            await wait { island.store.state.presentation == .open(.home) }
            #expect(island.store.state.presentation == .open(.home))
            #expect(opened.isEmpty)
        }

        // Covers: REQ-UI-006, REQ-MEET-003
        @Test func theEndOfAMeetingOnTodayDoesNotJoinTheNextOne() async throws {
            await show(meeting("Review", from: 0, to: 30), meeting("Planning", from: 10, to: 60))
            await island.show(.today)

            island.time.advance(by: .seconds(1800))
            await wait { shows("Ended") }
            await wait(until: { false }, turns: 10)
            try island.press("\r", code: 36)

            await wait { island.store.state.presentation == .open(.home) }
            #expect(island.store.state.presentation == .open(.home))
            #expect(opened.isEmpty)
        }

        // Covers: REQ-HOME-002
        @Test func theTodayTileCountsWhatNextDoesNotShow() async {
            await show(meeting("Review", from: 0, to: 30), meeting("Planning", from: 60, to: 90))
            #expect(island.texts.contains("Today, 1 more"))

            island.time.advance(by: .seconds(1800))
            await wait { shows("Ended") }

            // The row of Next still belongs to Review.
            #expect(island.texts.contains("Today, 1 more"))
        }

        // Covers: SCN-MEET-003-1, REQ-MEET-003
        @Test func aMeetingWithoutALinkOpensItsDetails() async throws {
            await show(meeting("Review", from: 30, to: 60, place: "Room 4", join: nil))
            #expect(shows("\(clock.time(date(30))) · Room 4"))
            #expect(island.isEnabled("Join Review") == nil)

            try island.press("\r", code: 36)

            await wait { shows("No meeting link") }
            #expect(island.store.state.presentation == .open(.today))
            #expect(shows("\(clock.time(date(30))) to \(clock.time(date(60)))"))
            #expect(shows("Room 4"))
            #expect(shows("No meeting link"))
            #expect(opened.isEmpty)
        }

        // Covers: SCN-MEET-002-3, REQ-MEET-003
        @Test func todayListsEveryMeetingOfTheDay() async {
            var tomorrow = meeting("Retro", from: 1500, to: 1530)
            tomorrow.isTomorrow = true
            island.time.advance(by: .seconds(1200))
            await show(
                meeting("Standup", from: 0, to: 15), meeting("Review", from: 30, to: 60),
                meeting("Planning", from: 30, to: 60, place: "Room 4", join: nil), tomorrow)
            #expect(island.texts.contains("Today, 1 more"))

            await island.show(.today)

            #expect(shows("Standup") && shows("Ended · Zoom"))
            #expect(shows("Review") && shows("Planning") && shows("Room 4"))
            // One stop for VoiceOver, with the time.
            #expect(island.texts.contains("\(clock.time(date(30))), Review, Zoom"))
            #expect(!shows("Retro"))
            #expect(island.isEnabled("Join Standup") == nil)
            #expect(island.isEnabled("Join Review") == true)
        }

        // Covers: REQ-MEET-003
        @Test func detailsOfAMeetingTomorrowAreInTheList() async {
            var tomorrow = meeting("Retro", from: 1500, to: 1530, join: nil)
            tomorrow.isTomorrow = true
            await show(tomorrow)
            #expect(shows("Tomorrow \(clock.time(date(1500))) · No meeting link"))
            #expect(island.texts.contains("Today, No meetings"))

            island.store.send(.meetings(.view("Retro")))

            await wait { shows("Tomorrow, \(clock.time(date(1500)))") }
            #expect(shows("Retro"))
            #expect(shows("Tomorrow, \(clock.time(date(1500))) to \(clock.time(date(1530)))"))
        }

        // Covers: REQ-MEET-001
        @Test func todayWithoutAccessAsksToo() async {
            openUndecided()
            await island.show(.today)

            #expect(island.isEnabled("Show meetings") == true)
        }

        // A long day must stay inside the screen.
        // Covers: REQ-UI-006
        @Test func aLongDayScrolls() async {
            let meetings = (0..<50).map { meeting("M\($0)", from: Double($0) * 10, to: Double($0) * 10 + 5) }
            island.store.send(.meetings(.read(.granted, meetings)))

            await island.show(.today)

            #expect(island.panel.frame.height < 500)
        }
    }
}
