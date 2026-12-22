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

enum Meetings {
    private static let urgentBefore: TimeInterval = 120
    private static let urgentAfter: TimeInterval = 300

    static func ahead(_ meetings: [Meeting], now: Date) -> [Meeting] {
        meetings.filter { $0.end > now }.sorted { ($0.start, $0.id) < ($1.start, $1.id) }
    }

    /// The first meeting around its start that the user did not join.
    static func urgent(_ meetings: [Meeting], joined: String?, now: Date) -> Meeting? {
        ahead(meetings, now: now).first {
            $0.id != joined && $0.start.timeIntervalSince(now) <= urgentBefore
                && now.timeIntervalSince($0.start) < urgentAfter
        }
    }
}
