import Foundation
import SwarmIslandCore
import Synchronization

/// A clock and scheduler that move only when a test calls `advance(by:)`.
@MainActor
public final class FakeTime: TimeSource, WakeScheduler {
    private nonisolated let clock = Mutex(Date(timeIntervalSinceReferenceDate: 0))
    private var pending: (date: Date, fire: @MainActor () -> Void)?

    public init() {}

    public nonisolated var now: Date { clock.withLock { $0 } }

    public func set(_ date: Date?, fire: @escaping @MainActor () -> Void) {
        pending = date.map { (date: $0, fire: fire) }
    }

    /// Fires all that is due, in order. A callback reads the date of its deadline as `now`.
    public func advance(by duration: Duration) {
        let (seconds, attoseconds) = duration.components
        let end = now.addingTimeInterval(Double(seconds) + Double(attoseconds) / 1e18)
        while let due = pending, due.date <= end {
            pending = nil
            clock.withLock { $0 = max($0, due.date) }
            due.fire()
        }
        clock.withLock { $0 = end }
    }
}
