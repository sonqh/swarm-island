// Implements: REQ-RES-001
import Foundation
import SwarmIslandCore

public struct SystemTime: TimeSource {
    public init() {}

    public var now: Date { Date(timeIntervalSinceReferenceDate: 0) }
}

@MainActor
public final class SystemScheduler: WakeScheduler {
    public init() {}

    static func tolerance(forWait seconds: TimeInterval) -> Duration { .zero }

    public func set(_ date: Date?, fire: @escaping @MainActor () -> Void) {
        if date != nil { fire() }
    }
}
