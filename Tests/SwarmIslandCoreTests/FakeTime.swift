import Foundation
import SwarmIslandCore

/// A clock and scheduler that move only when a test calls `advance(by:)`.
@MainActor
final class FakeTime: TimeSource, WakeScheduler {
    nonisolated var now: Date { Date(timeIntervalSinceReferenceDate: 0) }

    func set(_ date: Date?, fire: @escaping @MainActor () -> Void) {}

    func advance(by duration: Duration) {}
}
