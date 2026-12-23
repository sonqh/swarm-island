// Implements: REQ-UI-006
// Implements: REQ-SHELF-002
import AppKit

/// Remembers the app that the user works in, and gives it the front place back when macOS made this app active.
@MainActor
final class FrontApp {
    /// A test replaces the parts that would touch the real Mac.
    var current: () -> NSRunningApplication? = { NSWorkspace.shared.frontmostApplication }
    var isActive: () -> Bool = { NSRunningApplication.current.isActive }
    var activate: (NSRunningApplication) -> Void = { app in
        NSApp.yieldActivation(to: app)
        app.activate(from: .current)
    }

    private(set) var app: NSRunningApplication?

    func remember() { app = current() }

    func giveBack() {
        guard isActive(), let app, app != .current else { return }
        activate(app)
    }
}
