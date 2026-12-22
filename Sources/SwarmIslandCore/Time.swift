// Implements: REQ-RES-001
import Foundation

public protocol TimeSource: Sendable {
    var now: Date { get }
}

@MainActor
public protocol WakeScheduler: AnyObject {
    /// Replaces the pending deadline. Calls `fire` once at `date`, or at once when `date` is in the past.
    func set(_ date: Date?, fire: @escaping @MainActor () -> Void)
}
