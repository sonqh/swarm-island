// Implements: REQ-UI-010
// Implements: REQ-UI-007
import SwarmIslandCore
import SwiftUI

struct SettingsView: View {
    enum Page: Hashable { case general, privacy }

    let settings: IslandSettings
    let loginItem: LoginItemState
    /// The shortcut that macOS refused, because another app owns it.
    var refusedShortcut: IslandSettings.ShortcutChoice?
    var page = Page.general
    var onChange: (IslandSettings) -> Void = { _ in }
    var onLoginItem: (Bool) -> Void = { _ in }
    var onOpenLoginItems: () -> Void = {}

    var body: some View { EmptyView() }
}
