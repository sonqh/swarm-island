// Implements: REQ-MEET-002
// Implements: REQ-MEET-004
import Foundation

public struct Meeting: Equatable, Sendable, Identifiable {
    public var id: String
    public var title: String
    public var start: Date
    public var end: Date
    /// The text of the location, never a URL.
    public var place: String?
    public var join: JoinLink?
    public var isTomorrow = false

    public init(
        id: String, title: String, start: Date, end: Date, place: String? = nil, join: JoinLink? = nil
    ) {
        self.id = id
        self.title = title
        self.start = start
        self.end = end
        self.place = place
        self.join = join
    }
}

public struct JoinLink: Equatable, Sendable {
    public var service: String
    public var url: URL

    public init(service: String, url: URL) {
        self.service = service
        self.url = url
    }
}

public enum MeetingStage: Equatable, Sendable { case upcoming, started, joined, ended }

public enum MeetingEvent: Equatable, Sendable {
    /// The user selected Show meetings.
    case ask
    /// The calendar, the day or the access can be another one now.
    case changed
    /// The answer to `readCalendar`. Without access it has no meetings.
    case read(CalendarAccess, [Meeting])
    case join(Meeting.ID)
    /// Shows the details of an event on Today.
    case view(Meeting.ID)
}

public enum Meetings {
    private static let urgentBefore: TimeInterval = 120
    private static let urgentAfter: TimeInterval = 300

    /// The ID of the row of Next.
    public static func itemID(_ meeting: Meeting) -> NextItem.ID { "meeting:\(meeting.id)" }

    static func ahead(_ meetings: [Meeting], now: Date) -> [Meeting] {
        meetings.filter { $0.end > now }.sorted { ($0.start, $0.id) < ($1.start, $1.id) }
    }

    /// The first meeting around its start that the user did not join.
    static func urgent(_ ahead: [Meeting], joined: Meeting.ID?, now: Date) -> Meeting? {
        ahead.first {
            $0.id != joined && now >= $0.start.addingTimeInterval(-urgentBefore) && isFresh($0, now: now)
        }
    }

    /// `pinned` is the meeting on the open Home. It stays until it ends.
    static func next(
        _ ahead: [Meeting], pinned: Meeting.ID?, urgent: Meeting?, joined: Meeting.ID?, now: Date
    ) -> Meeting? {
        ahead.first { $0.id == pinned } ?? urgent ?? ahead.first { $0.id == joined }
            ?? ahead.first { isFresh($0, now: now) } ?? ahead.first
    }

    /// The next moment when `urgent` or `next` can have another answer.
    static func nextChange(_ meetings: [Meeting], now: Date) -> Date? {
        meetings.flatMap {
            [
                $0.start.addingTimeInterval(-urgentBefore), $0.start,
                $0.start.addingTimeInterval(urgentAfter), $0.end,
            ]
        }.filter { $0 > now }.min()
    }

    /// Starts later, or started a moment ago.
    private static func isFresh(_ meeting: Meeting, now: Date) -> Bool {
        now < meeting.start.addingTimeInterval(urgentAfter)
    }
}
