#if DEBUG
    import SwarmIslandCore
    import SwiftUI

    /// One picture of the island for review. `SnapshotTests` renders each one.
    struct IslandScene {
        let name: String
        let view: AnyView

        @MainActor static let all: [IslandScene] = [
            scene("idle", .closed),
            scene("peek", .peek),
            scene("home-empty", .open(.home)),
            scene("home-empty-large", .open(.home), largerText: true),
            scene("home-menu-bar", .open(.home), isBelowMenuBar: true),
            IslandScene(
                name: "settings-general",
                view: AnyView(SettingsView(settings: IslandSettings(), loginItem: .off))),
            IslandScene(
                name: "settings-shortcut-in-use",
                view: AnyView(
                    SettingsView(
                        settings: IslandSettings(), loginItem: .needsApproval,
                        conflict: ShortcutConflict(choice: .optionSpace)))
            ),
            IslandScene(
                name: "settings-privacy",
                view: AnyView(SettingsView(settings: IslandSettings(), loginItem: .off, page: .privacy))),
        ]

        @MainActor
        private static func scene(
            _ name: String, _ presentation: Presentation, largerText: Bool = false,
            isBelowMenuBar: Bool = false
        ) -> IslandScene {
            // A common MacBook camera and screen, in points.
            let view = IslandView(
                presentation: presentation,
                camera: isBelowMenuBar ? .zero : CGSize(width: 200, height: 32),
                screen: CGSize(width: 1512, height: 982), largerText: largerText,
                isBelowMenuBar: isBelowMenuBar)
            return IslandScene(name: name, view: AnyView(view))
        }
    }
#endif
