// Implements: REQ-UI-008
import AppKit
import SwarmIslandCore

@MainActor
final class MenuBarItem: NSObject {
    /// Where the panel opens on a screen without a camera housing.
    struct Anchor: Equatable {
        var entry: CGRect
        var screen: CGRect
    }

    let statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)

    init(
        store: IslandStore, onSettings: @escaping () -> Void = {}, quit: @escaping () -> Void = {},
        showMenu: ((NSMenu) -> Void)? = nil
    ) {}

    var anchor: Anchor? { nil }

    func menu() -> NSMenu { NSMenu() }

    func click(_ event: NSEvent?) {}

    func stop() {}
}
