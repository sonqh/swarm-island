// Implements: REQ-MEET-004
import Foundation

public enum CalendarAccess: Equatable, Sendable {
    /// macOS did not ask the user yet.
    case undecided
    case granted, refused
}

/// Lets one read run at a time and starts at most one in a second. macOS can send many changes in a burst.
public struct CalendarReads: Equatable, Sendable {
    private static let pause: TimeInterval = 1

    /// Something changed after the last read started.
    var isWanted = false
    public internal(set) var isRunning = false
    private var lastStart: Date?

    /// Nil also while a read runs, because its answer starts the next one.
    var deadline: Date? {
        isWanted && !isRunning ? lastStart?.addingTimeInterval(Self.pause) : nil
    }

    /// Returns true if the caller must read now.
    mutating func start(now: Date) -> Bool {
        guard isWanted, !isRunning else { return false }
        // A last start in the future means that the user set the clock back.
        if let lastStart, lastStart <= now, now < lastStart.addingTimeInterval(Self.pause) { return false }
        self = CalendarReads(isWanted: false, isRunning: true, lastStart: now)
        return true
    }
}
