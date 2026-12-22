// Implements: REQ-UI-010
import AppKit
import SwarmIslandCore
import SwarmIslandSystem
import SwiftUI

/// The normal window of the settings. It alone may make the app active.
@MainActor
final class SettingsWindow: NSObject, NSWindowDelegate {
    let window: NSWindow
    private let store: IslandStore
    private let loginItem: any LoginItemService
    private let conflict: () -> ShortcutConflict?
    private var loginItemState = LoginItemState.off
    /// The app that gets the keyboard back when the window closes.
    private(set) var previousApp: NSRunningApplication?
    /// Counts the answers of macOS, because a refusal must draw the switch again too.
    private var answers = 0
    private var isStopped = false

    init(
        store: IslandStore, loginItem: any LoginItemService,
        conflict: @escaping () -> ShortcutConflict?
    ) {
        self.store = store
        self.loginItem = loginItem
        self.conflict = conflict
        window = ClosableWindow(
            contentRect: .zero, styleMask: [.titled, .closable], backing: .buffered, defer: true)
        super.init()
        window.title = "SwarmIsland Settings"
        window.isReleasedWhenClosed = false
        window.delegate = self
    }

    var content: SettingsView {
        SettingsView(
            settings: store.state.settings, loginItem: loginItemState, conflict: conflict(),
            onChange: { [weak self] in self?.store.send(.settingsChanged($0)) },
            onLoginItem: { [weak self] in
                guard let self else { return }
                show(loginItem.set($0))
            },
            onOpenLoginItems: { [weak self] in self?.loginItem.openSystemSettings() })
    }

    /// `screen` is where the user asked for the window. An open window stays where it is.
    func show(on screen: CGRect? = nil) {
        guard !isStopped else { return }
        show(loginItem.state)
        remember(NSWorkspace.shared.frontmostApplication)
        if !window.isVisible {
            // The first content has no size before its layout, and the window would hang to the right.
            window.layoutIfNeeded()
            if let screen {
                window.setFrameOrigin(Layout.settingsOrigin(size: window.frame.size, screen: screen))
            } else {
                window.center()
            }
            NSWorkspace.shared.notificationCenter.addObserver(
                self, selector: #selector(appActivated), name: NSWorkspace.didActivateApplicationNotification,
                object: nil)
        }
        window.makeKeyAndOrderFront(nil)
        activate()
        // macOS can refuse to activate the app. Then the window must still be in front.
        window.orderFrontRegardless()
    }

    /// macOS refuses `NSApp.activate()` after a key in the island, because the other app is still active. Then
    /// the window would be in front while the keys go to that app. So ask in the name of that app.
    private func activate() {
        if let front = NSWorkspace.shared.frontmostApplication, front != .current,
            NSRunningApplication.current.activate(from: front)
        {
            return
        }
        NSApp.activate()
    }

    func stop() {
        isStopped = true
        window.close()
        window.contentViewController = nil
    }

    /// The user can come back from Login Items with a new answer.
    func windowDidBecomeKey(_ notification: Notification) {
        let state = loginItem.state
        if state != loginItemState { show(state) }
    }

    /// macOS leaves an app without windows active, and then nobody would hear the keyboard.
    func windowWillClose(_ notification: Notification) {
        NSWorkspace.shared.notificationCenter.removeObserver(self)
        guard let previousApp else { return }
        self.previousApp = nil
        guard NSRunningApplication.current.isActive else { return }
        NSApp.yieldActivation(to: previousApp)
        previousApp.activate(from: .current)
    }

    /// The user can work in other apps while the window stays open.
    @objc private func appActivated(_ notification: Notification) {
        remember(notification.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication)
    }

    private func remember(_ app: NSRunningApplication?) {
        // macOS makes the lock screen the active app too, and after the unlock it hears no keys.
        guard let app, app != .current, app.bundleIdentifier != "com.apple.loginwindow" else { return }
        previousApp = app
    }

    private func show(_ state: LoginItemState) {
        guard !isStopped else { return }
        loginItemState = state
        answers += 1
        let root = SettingsRoot(owner: self, answer: answers)
        if let host = window.contentViewController as? NSHostingController<SettingsRoot> {
            host.rootView = root
        } else {
            window.contentViewController = NSHostingController(rootView: root)
        }
    }
}

/// Reads the store in its body, so that SwiftUI draws each change of it.
private struct SettingsRoot: View {
    weak var owner: SettingsWindow?
    /// A new number makes SwiftUI read the owner again.
    let answer: Int

    var body: some View { owner?.content }
}

/// The app has no menu, so nothing else offers ⌘W.
private final class ClosableWindow: NSWindow {
    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        let modifiers = event.modifierFlags.intersection([.command, .option, .control, .shift])
        if modifiers == .command, event.charactersIgnoringModifiers == "w" {
            performClose(nil)
            return true
        }
        return super.performKeyEquivalent(with: event)
    }
}
