import EventKit
import Foundation
import SwarmIslandCore
import Synchronization
import Testing

@testable import SwarmIslandSystem

/// A calendar without macOS. It counts what the reader asks for.
private final class FakeSource: CalendarSource, Sendable {
    struct Record {
        var access = CalendarAccess.granted
        var entries: [CalendarEntry] = []
        var requests = 0
        var ranges: [DateInterval] = []
    }

    let record: Mutex<Record>

    init(_ access: CalendarAccess = .granted, _ entries: [CalendarEntry] = []) {
        record = Mutex(Record(access: access, entries: entries))
    }

    func access() -> CalendarAccess { record.withLock { $0.access } }

    func requestAccess(completion: @escaping @Sendable () -> Void) {
        record.withLock { $0.requests += 1 }
        completion()
    }

    func entries(in range: DateInterval) -> [CalendarEntry] {
        record.withLock {
            $0.ranges.append(range)
            return $0.entries
        }
    }
}

private let day = Date(timeIntervalSinceReferenceDate: 0)
private func at(_ hour: Double) -> Date { day.addingTimeInterval(hour * 3600) }
private func entry(_ id: String, _ title: String = "Standup", from: Double = 10, to: Double = 11)
    -> CalendarEntry
{
    CalendarEntry(id: id, title: title, start: at(from), end: at(to))
}

struct CalendarReaderTests {
    private var calendar: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .gmt
        return calendar
    }

    private func read(_ entries: CalendarEntry..., now: Date = at(9)) async -> [Meeting] {
        let reader = CalendarReader(source: FakeSource(.granted, entries), calendar: calendar)
        return await reader.read(now: now).meetings
    }

    // Covers: REQ-MEET-002
    @Test func itReadsFromTheStartOfTodayToTheEndOfTomorrow() async {
        let source = FakeSource()

        _ = await CalendarReader(source: source, calendar: calendar).read(now: at(9))

        #expect(source.record.withLock { $0.ranges } == [DateInterval(start: at(0), end: at(48))])
    }

    // Covers: REQ-MEET-002
    @Test func itIgnoresWhatIsNoMeetingOfTheUser() async {
        var (allDay, canceled, declined) = (entry("a", "A"), entry("b", "B"), entry("c", "C"))
        allDay.isAllDay = true
        canceled.isCanceled = true
        declined.isDeclined = true

        let meetings = await read(allDay, canceled, declined, entry("d", "D"))

        #expect(meetings.map(\.title) == ["D"])
    }

    // Covers: REQ-MEET-002
    @Test func theSameEventInTwoCalendarsCountsOnce() async throws {
        var linked = entry("b")
        linked.notes = "https://zoom.us/j/1"

        let meetings = await read(entry("a"), linked, entry("c"))

        #expect(meetings.count == 1)
        #expect(meetings.first?.join?.service == "Zoom")
        // Another time, end or title is another meeting.
        #expect(
            await read(entry("a"), entry("a", from: 12, to: 13), entry("b", to: 12), entry("c", "Review"))
                .count
                == 4)
    }

    // The copy with the link has the larger ID, so its place in the list is another one.
    // Covers: REQ-MEET-002
    @Test func theCopyWithTheLinkKeepsTheOrder() async {
        var linked = entry("c")
        linked.notes = "https://zoom.us/j/1"

        #expect(await read(entry("a"), entry("b", "Review"), linked).map(\.title) == ["Review", "Standup"])
    }

    // Repeated events share the identifier.
    // Covers: SCN-MEET-002-3
    @Test func theIDNamesOneOccurrenceAndOrdersMeetingsOfTheSameTime() async {
        let meetings = await read(
            entry("b", "B"), entry("a", "A"), entry("z", "Z", from: 34, to: 35), entry("z", "Z"))

        #expect(meetings.map(\.title) == ["A", "B", "Z", "Z"])
        #expect(Set(meetings.map(\.id)).count == 4)
        #expect(
            await read(entry("a"), now: at(9)).first?.id == (await read(entry("a"), now: at(12))).first?.id)
    }

    // Covers: REQ-MEET-002
    @Test func itKeepsTheFirst50() async {
        let entries = (0..<60).reversed().map { entry("\($0)", "\($0)", from: Double($0) / 10, to: 20) }
        let reader = CalendarReader(source: FakeSource(.granted, entries), calendar: calendar)

        #expect(await reader.read(now: at(0)).meetings.map(\.title) == (0..<50).map { "\($0)" })
    }

    // Covers: REQ-MEET-002
    @Test(
        arguments: [
            ("Room 4", "Room 4"), ("Room 4, https://zoom.us/j/1", "Room 4"), ("https://zoom.us/j/1", nil),
            ("Room (4) (https://zoom.us/j/1)", "Room (4)"),
            ("Main Office\n1 Long Street", "Main Office"), ("  ", nil), (nil, nil),
        ] as [(String?, String?)])
    func thePlaceIsNeverAURL(location: String?, place: String?) async {
        var entry = entry("a")
        entry.location = location

        #expect(await read(entry).first?.place == place)
    }

    // Covers: REQ-MEET-002
    @Test func aMeetingOfTomorrowSaysSo() async {
        let meetings = await read(entry("a", "A"), entry("b", "B", from: 24, to: 25))

        #expect(meetings.map(\.isTomorrow) == [false, true])
    }

    // Covers: SCN-MEET-001-2, REQ-MEET-001
    @Test(arguments: [CalendarAccess.undecided, .refused])
    func withoutAccessItReadsNothingAndAsksNothing(access: CalendarAccess) async {
        let source = FakeSource(access, [entry("a")])

        let result = await CalendarReader(source: source, calendar: calendar).read(now: at(9))

        #expect(result == CalendarReading(access: access, meetings: []))
        #expect(source.record.withLock { $0.ranges.isEmpty && $0.requests == 0 })
    }

    // Covers: REQ-MEET-001
    @Test func aRequestAsksOnce() async {
        let source = FakeSource(.undecided)

        await CalendarReader(source: source, calendar: calendar).requestAccess()

        #expect(source.record.withLock { $0.requests } == 1)
    }

    // Covers: REQ-MEET-001
    @Test(arguments: [
        (EKAuthorizationStatus.fullAccess, CalendarAccess.granted), (.notDetermined, .undecided),
        (.denied, .refused), (.restricted, .refused), (.writeOnly, .refused),
    ])
    func onlyFullAccessCounts(status: EKAuthorizationStatus, access: CalendarAccess) {
        #expect(CalendarAccess(status) == access)
    }
}
