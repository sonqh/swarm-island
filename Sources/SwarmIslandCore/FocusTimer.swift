// Implements: REQ-TIMER-001
// Implements: REQ-TIMER-002
// Implements: REQ-TIMER-003
import Foundation

/// The end is a wall clock date, so sleep needs no special case.
public struct FocusTimer: Equatable, Sendable {
    public enum Kind: Equatable, Sendable { case focus, breakTime, custom }
    public enum Phase: Equatable, Sendable {
        case running(until: Date)
        case paused(remaining: TimeInterval)
        case finished(at: Date)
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
        case .custom: "Timer"
        }
    }

    public var endedText: String { kind == .custom ? "Timer ended" : "\(name) timer ended" }
    public var finishedText: String { kind == .custom ? "Timer finished" : "\(name) timer finished" }
}

/// The text in the field of a custom timer.
public struct TimerMinutes: Equatable, Sendable {
    static let step = 5

    public var text = "15"

    public init() {}

    /// Nil when the text is not a whole number in the range.
    public var value: Int? {
        let digits = text.trimmingCharacters(in: .whitespaces)
        // `Int` also takes a sign.
        guard digits.allSatisfy({ ("0"..."9").contains($0) }), let value = Int(digits),
            FocusTimer.minutes.contains(value)
        else { return nil }
        return value
    }

    public var canStepDown: Bool { (value ?? 0) > Self.step }
    public var canStepUp: Bool { value != FocusTimer.minutes.upperBound }

    public mutating func stepDown() { text = String(max(Self.step, (value ?? 0) - Self.step)) }
    public mutating func stepUp() {
        text = String(min(FocusTimer.minutes.upperBound, (value ?? 0) + Self.step))
    }
}

public enum TimerEvent: Equatable, Sendable {
    case start(FocusTimer.Kind, minutes: Int)
    case pause, resume, end, undoEnd, dismiss
}

/// A timer that the user ended. It waits for Undo.
public struct EndedTimer: Equatable, Sendable {
    public var timer: FocusTimer
    /// Undo came after the end time.
    public var isTooLate = false

    public init(_ timer: FocusTimer) { self.timer = timer }
}

extension IslandState {
    mutating func handle(_ event: TimerEvent, now: Date) {
        switch (event, timer?.phase) {
        case (.start(let kind, let minutes), _):
            guard FocusTimer.minutes.contains(minutes) else { return }
            let duration = TimeInterval(minutes * 60)
            timer = FocusTimer(
                kind: kind, duration: duration, phase: .running(until: now.addingTimeInterval(duration)))
            endedTimer = nil
            if presentation == .open(.customTimer) { presentation = .open(.timer) }
        case (.pause, .running(let until)):
            timer?.phase = .paused(remaining: until.timeIntervalSince(now))
        case (.resume, .paused(let remaining)):
            timer?.phase = .running(until: now.addingTimeInterval(remaining))
        case (.end, .running), (.end, .paused):
            endedTimer = timer.map { EndedTimer($0) }
            timer = nil
        case (.undoEnd, nil):
            guard let ended = endedTimer?.timer else { return }
            if case .running(let until) = ended.phase, until <= now {
                endedTimer?.isTooLate = true
            } else {
                timer = ended
                endedTimer = nil
            }
        case (.dismiss, .finished):
            timer = nil
        default:
            break  // The button belongs to an older state.
        }
    }

    /// Finishes a timer whose end has passed, once.
    mutating func settleTimer(now: Date) -> [IslandEffect] {
        guard let timer, case .running(let until) = timer.phase, until <= now else { return [] }
        self.timer?.phase = .finished(at: until)
        return [.announce(timer.finishedText)]
    }

    var timerDeadline: Date? {
        if case .running(let until) = timer?.phase { until } else { nil }
    }
}
