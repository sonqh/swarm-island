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
    private let refusedShortcut: () -> IslandSettings.ShortcutChoice?
    private var loginItemState = LoginItemState.off
    /// The app that gets the keyboard back when the window closes.
    private var previousApp: NSRunningApplication?

    init(
        store: IslandStore, loginItem: any LoginItemService,
        refusedShortcut: @escaping () -> IslandSettings.ShortcutChoice?
    ) {
        self.store = store
        self.loginItem = loginItem
        self.refusedShortcut = refusedShortcut
        window = ClosableWindow(
            contentRect: .zero, styleMask: [.titled, .closable], backing: .buffered, defer: true)
        super.init()
        window.title = "SwarmIsland Settings"
        window.isReleasedWhenClosed = false
        window.delegate = self
    }

    var content: SettingsView {
        SettingsView(
            settings: store.state.settings, loginItem: loginItemState, refusedShortcut: refusedShortcut(),
            onChange: { [weak self] in self?.store.send(.settingsChanged($0)) },
            onLoginItem: { [weak self] in
                guard let self else { return }
                show(loginItem.set($0))
            },
            onOpenLoginItems: { [weak self] in self?.loginItem.openSystemSettings() })
    }

    func show() {
        show(loginItem.state)
        if !window.isVisible {
            window.center()
            let front = NSWorkspace.shared.frontmostApplication
            previousApp = front == .current ? nil : front
        }
        NSApp.activate()
        window.makeKeyAndOrderFront(nil)
        // macOS can refuse to activate the app. Then the window must still be in front.
        window.orderFrontRegardless()
    }

    func stop() {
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
        guard let previousApp else { return }
        self.previousApp = nil
        guard NSRunningApplication.current.isActive else { return }
        NSApp.yieldActivation(to: previousApp)
        previousApp.activate(from: .current)
    }

    private func show(_ state: LoginItemState) {
        loginItemState = state
        let root = SettingsRoot(owner: self, loginItem: state)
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
    /// Makes a new answer of macOS a new view.
    let loginItem: LoginItemState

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
