// Implements: REQ-RES-001
import Foundation
import SwarmIslandCore

public struct SystemTime: TimeSource {
    public init() {}

    public var now: Date { Date() }
}

/// One `Task` for the one deadline. `ContinuousClock` also runs while the Mac sleeps.
@MainActor
public final class SystemScheduler: WakeScheduler {
    private var pending: Task<Void, Never>?

    public init() {}

    static func tolerance(forWait seconds: TimeInterval) -> Duration {
        seconds < 10 ? .milliseconds(20) : .milliseconds(500)
    }

    public func set(_ date: Date?, fire: @escaping @MainActor () -> Void) {
        pending?.cancel()
        pending = nil
        guard let date else { return }
        let wait = max(0, date.timeIntervalSinceNow)
        pending = Task {
            try? await Task.sleep(
                for: .seconds(wait), tolerance: Self.tolerance(forWait: wait), clock: .continuous)
            if !Task.isCancelled {
                fire()
            }
        }
    }
}
