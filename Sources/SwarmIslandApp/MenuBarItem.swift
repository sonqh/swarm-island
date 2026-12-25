// Implements: REQ-UI-008
// Implements: REQ-REL-002
import AppKit
import SwarmIslandCore

/// The one entry in the menu bar.
@MainActor
final class MenuBarItem: NSObject {
    /// Where the panel opens on a screen without a camera housing.
    struct Anchor: Equatable {
        var entry: CGRect
        var screen: CGRect
    }

    let statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
    private let store: IslandStore
    private let onSettings: () -> Void
    private let onCheckForUpdates: () -> Void
    private let quit: () -> Void
    private let showMenu: ((NSMenu) -> Void)?
    private var isStopped = false

    /// `showMenu` replaces the real menu in a test, because an open menu blocks the main thread.
    init(
        store: IslandStore, onSettings: @escaping () -> Void, onCheckForUpdates: @escaping () -> Void,
        quit: @escaping () -> Void, showMenu: ((NSMenu) -> Void)? = nil
    ) {
        self.store = store
        self.onSettings = onSettings
        self.onCheckForUpdates = onCheckForUpdates
        self.quit = quit
        self.showMenu = showMenu
        super.init()
        guard let button = statusItem.button else { return }
        let image = NSImage(
            systemSymbolName: "rectangle.topthird.inset.filled", accessibilityDescription: "SwarmIsland")
        image?.isTemplate = true
        button.image = image
        button.setAccessibilityLabel("SwarmIsland")
        button.target = self
        button.action = #selector(clicked)
        button.sendAction(on: [.leftMouseUp, .rightMouseUp])
    }

    /// Nil while macOS shows no entry.
    var anchor: Anchor? {
        guard !isStopped, let window = statusItem.button?.window, let screen = window.screen else {
            return nil
        }
        return Anchor(entry: window.frame, screen: screen.frame)
    }

    func stop() {
        guard !isStopped else { return }
        isStopped = true
        NSStatusBar.system.removeStatusItem(statusItem)
    }

    /// A press by VoiceOver has no mouse event of its own and counts as a click.
    func click(_ event: NSEvent?) {
        guard !isStopped else { return }
        let isSecondary =
            event?.type == .rightMouseUp
            || event?.type == .leftMouseUp && event?.modifierFlags.contains(.control) == true
        guard isSecondary else { return store.send(.clicked) }
        if let showMenu {
            showMenu(menu())
        } else {
            // With a menu of its own, macOS places it below the menu bar and marks the entry. `popUp` left a
            // gap, and the menu moved under the pointer. Without the menu, a left click sends `clicked` again.
            statusItem.menu = menu()
            statusItem.button?.performClick(nil)
            statusItem.menu = nil
        }
    }

    func menu() -> NSMenu {
        let settings = store.state.settings
        let menu = NSMenu()
        menu.addItem(item("Settings…", #selector(openSettings)))
        menu.addItem(item("Check for Updates…", #selector(checkForUpdates)))
        menu.addItem(.separator())
        menu.addItem(item("Private mode", #selector(switchPrivateMode), isOn: settings.privateMode))
        menu.addItem(item("Quiet mode", #selector(switchQuietMode), isOn: settings.quietMode))
        menu.addItem(.separator())
        menu.addItem(item("Quit SwarmIsland", #selector(quitApp)))
        return menu
    }

    private func item(_ title: String, _ action: Selector, isOn: Bool = false) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: "")
        item.target = self
        item.state = isOn ? .on : .off
        return item
    }

    private func change(_ mode: WritableKeyPath<IslandSettings, Bool>) {
        guard !isStopped else { return }
        var settings = store.state.settings
        settings[keyPath: mode].toggle()
        store.send(.settingsChanged(settings))
    }

    @objc private func clicked() { click(NSApplication.shared.currentEvent) }
    @objc private func openSettings() { if !isStopped { onSettings() } }
    @objc private func checkForUpdates() { if !isStopped { onCheckForUpdates() } }
    @objc private func switchPrivateMode() { change(\.privateMode) }
    @objc private func switchQuietMode() { change(\.quietMode) }
    @objc private func quitApp() { if !isStopped { quit() } }
}
