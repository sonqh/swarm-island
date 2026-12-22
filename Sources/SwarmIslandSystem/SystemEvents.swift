// Implements: REQ-UI-003
// Implements: REQ-UI-007
// Implements: REQ-RES-001
// Implements: REQ-MEET-004
import AppKit
import EventKit
import SwarmIslandCore

/// Turns the notifications of macOS into events of the island. It subscribes once, until `stop()`.
@MainActor
public final class SystemEvents: NSObject {
    /// Apple does not document the two names of the lock. Without them the session events still hide the
    /// content.
    private static let distributedEvents: [Notification.Name: IslandEvent] = [
        Notification.Name("com.apple.screenIsLocked"): .locked,
        Notification.Name("com.apple.screenIsUnlocked"): .unlocked,
    ]
    private static let workspaceEvents: [Notification.Name: IslandEvent] = [
        NSWorkspace.sessionDidResignActiveNotification: .locked,
        NSWorkspace.sessionDidBecomeActiveNotification: .unlocked,
        NSWorkspace.didWakeNotification: .clockChanged,
    ]
    private static let localEvents: [Notification.Name: IslandEvent] = [
        NSApplication.didChangeScreenParametersNotification: .displayChanged,
        .NSSystemClockDidChange: .clockChanged,
        .NSCalendarDayChanged: .meetings(.changed),
        .EKEventStoreChanged: .meetings(.changed),
    ]

    private let centers: [NotificationCenter]
    private let send: @MainActor (IslandEvent) -> Void
    private var isStopped = false

    public init(
        distributed: NotificationCenter = DistributedNotificationCenter.default(),
        workspace: NotificationCenter = NSWorkspace.shared.notificationCenter,
        local: NotificationCenter = .default, send: @escaping @MainActor (IslandEvent) -> Void
    ) {
        centers = [distributed, workspace, local]
        self.send = send
        super.init()
        subscribe(to: distributed, Self.distributedEvents.keys)
        subscribe(to: workspace, Self.workspaceEvents.keys)
        subscribe(to: local, Self.localEvents.keys)
    }

    public func stop() {
        isStopped = true
        for center in centers { center.removeObserver(self) }
    }

    private func subscribe(to center: NotificationCenter, _ names: some Sequence<Notification.Name>) {
        for name in names {
            if let center = center as? DistributedNotificationCenter {
                // The app is never active, and AppKit can hold back these notifications from such an app.
                center.addObserver(
                    self, selector: #selector(receive), name: name, object: nil,
                    suspensionBehavior: .deliverImmediately)
            } else {
                center.addObserver(self, selector: #selector(receive), name: name, object: nil)
            }
        }
    }

    /// macOS does not document the thread of each notification.
    @objc private nonisolated func receive(_ notification: Notification) {
        let name = notification.name
        if Thread.isMainThread {
            MainActor.assumeIsolated { handle(name) }
        } else {
            // `stop()` can run before this task.
            Task { @MainActor in
                if !self.isStopped { self.handle(name) }
            }
        }
    }

    private func handle(_ name: Notification.Name) {
        // No name is in two tables.
        let event = Self.distributedEvents[name] ?? Self.workspaceEvents[name] ?? Self.localEvents[name]
        if let event { send(event) }
    }
}
