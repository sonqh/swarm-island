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

    public init() {}

    public init(_ state: IslandState, now: Date) {
        let urgent = Meetings.urgent(state.meetings, joined: state.joinedMeeting, now: now)
        next = Meetings.ahead(state.meetings, now: now).first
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
