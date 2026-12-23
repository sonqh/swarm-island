// Implements: REQ-UI-006
// Implements: REQ-SHELF-002
import AppKit

/// Remembers the app that the user works in, and gives it the front place back when macOS made this app active
/// without a reason. That happens when a dragged file rests on the island for about a second.
@MainActor
final class FrontApp: NSObject {
    /// A test replaces the parts that would touch the real Mac.
    var current: () -> NSRunningApplication? = { NSWorkspace.shared.frontmostApplication }
    var isActive: () -> Bool = { NSRunningApplication.current.isActive }
    var activate: (NSRunningApplication) -> Void = { app in
        NSApp.yieldActivation(to: app)
        app.activate(from: .current)
    }
    /// True while a window of this app needs the keyboard, for example Settings.
    var keepsActivation: () -> Bool = { false }

    /// The last active app that is not this one.
    private(set) var app: NSRunningApplication?
    private var centers: [NotificationCenter] = []

    /// Listens until `stop()`.
    func watch(
        workspace: NotificationCenter = NSWorkspace.shared.notificationCenter,
        local: NotificationCenter = .default
    ) {
        remember()
        centers = [workspace, local]
        workspace.addObserver(
            self, selector: #selector(appActivated), name: NSWorkspace.didActivateApplicationNotification,
            object: nil)
        local.addObserver(
            self, selector: #selector(becameActive), name: NSApplication.didBecomeActiveNotification,
            object: nil)
    }

    func stop() {
        for center in centers { center.removeObserver(self) }
        centers = []
    }

    func remember() { remember(current()) }

    func giveBack() {
        guard isActive(), let app else { return }
        activate(app)
    }

    /// macOS leaves an app without windows active, and then nobody would hear the keys.
    func returnUnlessNeeded() {
        if !keepsActivation() { giveBack() }
    }

    @objc private func appActivated(_ notification: Notification) {
        remember(notification.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication)
    }

    @objc private func becameActive(_ notification: Notification) {
        return
        guard !keepsActivation(), let app else { return }
        // `isActive` can still have its old value here, so the check comes one turn later.
        activate(app)
        Task { if !centers.isEmpty { returnUnlessNeeded() } }
    }

    private func remember(_ app: NSRunningApplication?) {
        // macOS makes the lock screen the active app too, and after the unlock it hears no keys.
        guard let app, app != .current, app.bundleIdentifier != "com.apple.loginwindow" else { return }
        self.app = app
    }
}
