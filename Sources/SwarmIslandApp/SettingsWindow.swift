// Implements: REQ-UI-010
import AppKit
import SwarmIslandCore
import SwarmIslandSystem
import SwiftUI

@MainActor
final class SettingsWindow: NSObject {
    let window = NSWindow()

    init(
        store: IslandStore, loginItem: any LoginItemService,
        refusedShortcut: @escaping () -> IslandSettings.ShortcutChoice?
    ) {
        self.store = store
    }

    private let store: IslandStore

    var content: SettingsView { SettingsView(settings: store.state.settings, loginItem: .off) }

    func show() {}

    func stop() {}
}
