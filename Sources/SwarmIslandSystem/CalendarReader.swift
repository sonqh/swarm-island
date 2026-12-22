// Implements: REQ-MEET-001
// Implements: REQ-MEET-002
import EventKit
import Foundation
import SwarmIslandCore

/// The part of an `EKEvent` that the app reads. It can leave the actor, and an `EKEvent` cannot.
struct CalendarEntry: Sendable {
    var id: String
    var title: String
    var start: Date
    var end: Date
    var url: URL?
    var location: String?
    var notes: String?
    var isAllDay = false
    var isCanceled = false
    /// The user said no to the invitation.
    var isDeclined = false
}

/// The calendar of macOS, or a fake one in a test. It has no function that changes an event.
protocol CalendarSource {
    func access() -> CalendarAccess
    func requestAccess(completion: @escaping @Sendable () -> Void)
    func entries(in range: DateInterval) -> [CalendarEntry]
}

/// The answer to one read.
public struct CalendarReading: Equatable, Sendable {
    public var access: CalendarAccess
    public var meetings: [Meeting]
}

/// Reads the calendar away from the main thread, because a large one takes time.
public actor CalendarReader {
    private static let limit = 50

    private let source: any CalendarSource
    private let calendar: Calendar

    /// The calendar of the user.
    public init() {
        self.init(source: EventKitSource(), calendar: .autoupdatingCurrent)
    }

    init(source: sending any CalendarSource, calendar: Calendar) {
        self.source = source
        self.calendar = calendar
    }

    /// Returns after the user answered the question of macOS.
    public func requestAccess() async {
        await withCheckedContinuation { continuation in
            source.requestAccess { continuation.resume() }
        }
    }

    /// The meetings of today and tomorrow.
    public func read(now: Date) -> CalendarReading {
        let access = source.access()
        let today = calendar.startOfDay(for: now)
        guard access == .granted, let tomorrow = calendar.date(byAdding: .day, value: 1, to: today),
            let end = calendar.date(byAdding: .day, value: 2, to: today)
        else { return CalendarReading(access: access, meetings: []) }

        let meetings = source.entries(in: DateInterval(start: today, end: end))
            .filter { !$0.isAllDay && !$0.isCanceled && !$0.isDeclined }
            .map { Self.meeting($0, tomorrow: tomorrow) }
        let sorted = Self.unique(meetings).sorted { ($0.start, $0.id) < ($1.start, $1.id) }
        return CalendarReading(access: access, meetings: Array(sorted.prefix(Self.limit)))
    }

    private static func meeting(_ entry: CalendarEntry, tomorrow: Date) -> Meeting {
        // Repeated events share an identifier.
        var meeting = Meeting(
            id: "\(entry.id)@\(entry.start.timeIntervalSinceReferenceDate)", title: entry.title,
            start: entry.start, end: entry.end, place: entry.location.flatMap(place),
            join: JoinLinks.find(url: entry.url, location: entry.location, notes: entry.notes))
        meeting.isTomorrow = entry.start >= tomorrow
        return meeting
    }

    /// The same event in two calendars counts once. The one with a join link stays.
    private static func unique(_ meetings: [Meeting]) -> [Meeting] {
        struct Key: Hashable {
            var title: String
            var start: Date
            var end: Date
        }
        var result: [Meeting] = []
        var indexes: [Key: Int] = [:]
        for meeting in meetings {
            let key = Key(title: meeting.title, start: meeting.start, end: meeting.end)
            if let index = indexes[key] {
                let other = result[index]
                // The smaller ID wins between two equal ones, so that each read gives the same answer.
                let isBetter =
                    (other.join == nil) == (meeting.join == nil) ? meeting.id < other.id : other.join == nil
                if isBetter { result[index] = meeting }
            } else {
                indexes[key] = result.count
                result.append(meeting)
            }
        }
        return result
    }

    /// The first line of the location without its links. Nil if nothing is left.
    private static func place(_ location: String) -> String? {
        var text = location
        let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue)
        let links =
            detector?.matches(in: location, range: NSRange(location.startIndex..., in: location)) ?? []
        for link in links.reversed() {
            if let range = Range(link.range, in: text) { text.removeSubrange(range) }
        }
        return text.replacing("()", with: "").split(whereSeparator: \.isNewline)
            .map { $0.trimmingCharacters(in: CharacterSet(charactersIn: ",;:|-<>").union(.whitespaces)) }
            .first { !$0.isEmpty }
    }
}

extension CalendarAccess {
    /// Only full access lets an app read events.
    init(_ status: EKAuthorizationStatus) {
        switch status {
        case .fullAccess: self = .granted
        case .notDetermined: self = .undecided
        default: self = .refused
        }
    }
}

/// The only code that touches EventKit. `CalendarReader` keeps it on its actor.
private final class EventKitSource: CalendarSource {
    /// Exists only after the user gave access or was asked for it.
    private lazy var store = EKEventStore()

    func access() -> CalendarAccess { CalendarAccess(EKEventStore.authorizationStatus(for: .event)) }

    func requestAccess(completion: @escaping @Sendable () -> Void) {
        // The next read asks macOS for the answer.
        store.requestFullAccessToEvents { _, _ in completion() }
    }

    func entries(in range: DateInterval) -> [CalendarEntry] {
        let predicate = store.predicateForEvents(withStart: range.start, end: range.end, calendars: nil)
        return store.events(matching: predicate).map { event in
            CalendarEntry(
                id: event.eventIdentifier ?? event.calendarItemIdentifier,
                title: event.title ?? "Meeting", start: event.startDate, end: event.endDate, url: event.url,
                location: event.location, notes: event.notes, isAllDay: event.isAllDay,
                isCanceled: event.status == .canceled,
                isDeclined: event.attendees?.contains {
                    $0.isCurrentUser && $0.participantStatus == .declined
                }
                    ?? false)
        }
    }
}
