// Implements: REQ-TIMER-001
// Implements: REQ-TIMER-002
// Implements: REQ-TIMER-003
import Foundation

/// The end is a wall clock date, so sleep needs no special case.
public struct FocusTimer: Equatable, Sendable {
    public enum Kind: Equatable, Sendable { case focus, breakTime, custom }
    public enum Phase: Equatable, Sendable {
        case running(until: Date), paused(remaining: TimeInterval), finished(at: Date)
    }

    public static let minutes = 1...180

    public var kind: Kind
    public var duration: TimeInterval
    public var phase: Phase

    public init(kind: Kind, duration: TimeInterval, phase: Phase) {
        self.kind = kind
        self.duration = duration
        self.phase = phase
    }

    public var name: String {
        switch kind {
        case .focus: "Focus"
        case .breakTime: "Break"
        case .custom: "Custom"
        }
    }
}

public enum TimerEvent: Equatable, Sendable {
    case start(FocusTimer.Kind, minutes: Int), pause, resume, end, undoEnd, dismiss
}

/// A timer that the user ended. It waits for Undo.
public struct EndedTimer: Equatable, Sendable {
    public var timer: FocusTimer
    /// Undo came after the end time.
    public var isTooLate = false

    public init(_ timer: FocusTimer) { self.timer = timer }
}

extension IslandState {
    mutating func handle(_ event: TimerEvent, now: Date) {}
}
