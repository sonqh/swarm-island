// Implements: REQ-HOME-003
import Foundation

public enum Activity: Equatable, Sendable {
    case timer(FocusTimer)
    case meeting(Meeting)
}

/// What the closed island and Peek show.
public struct Glance: Equatable, Sendable {
    public var activity: Activity?
    /// An urgent meeting that a choice in Settings or a finished timer hides.
    public var also: Meeting?
    public var next: Meeting?
    /// The meetings that did not end yet.
    public var ahead: Set<Meeting.ID> = []

    /// The meeting around its start that the user did not join.
    private var urgent: Meeting.ID?
    private var started: Set<Meeting.ID> = []
    private var joined: Meeting.ID?

    public init() {}

    public func stage(of meeting: Meeting) -> MeetingStage {
        if !ahead.contains(meeting.id) { return .ended }
        if meeting.id == joined { return .joined }
        return started.contains(meeting.id) ? .started : .upcoming
    }

    func isUrgent(_ meeting: Meeting) -> Bool { meeting.id == urgent }

    public init(_ state: IslandState, now: Date) {
        let meetings = Meetings.ahead(state.meetings, now: now)
        let joined = state.joinedMeeting
        let urgent = Meetings.urgent(meetings, joined: joined, now: now)
        let pinned = meetings.first { meeting in
            state.next.contains { $0.id == Meetings.itemID(meeting) }
        }
        ahead = Set(meetings.map(\.id))
        started = Set(meetings.filter { $0.start <= now }.map(\.id))
        self.joined = joined
        next = Meetings.next(meetings, pinned: pinned?.id, urgent: urgent, joined: joined, now: now)
        self.urgent = urgent?.id
        let timer = state.timer.map { Activity.timer($0) }
        let isFinished = if case .finished = state.timer?.phase { true } else { false }
        let chosen: Activity? =
            switch state.settings.closedIsland {
            case .automatic, .music: nil
            case .meeting: next.map { .meeting($0) }
            case .timer: timer
            }
        activity = chosen ?? (isFinished ? timer : urgent.map { .meeting($0) } ?? timer)
        if let urgent, activity != .meeting(urgent) { also = urgent }
    }
}
