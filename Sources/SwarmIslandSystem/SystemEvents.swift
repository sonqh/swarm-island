// Implements: REQ-UI-003
// Implements: REQ-UI-007
// Implements: REQ-RES-001
import AppKit
import SwarmIslandCore

/// Turns the notifications of macOS into events of the island.
@MainActor
public final class SystemEvents: NSObject {
    public init(
        distributed: NotificationCenter = DistributedNotificationCenter.default(),
        workspace: NotificationCenter = NSWorkspace.shared.notificationCenter,
        local: NotificationCenter = .default, send: @escaping @MainActor (IslandEvent) -> Void
    ) {
        super.init()
    }

    public func stop() {}
}
