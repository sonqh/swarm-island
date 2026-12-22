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
            scene("hud", hud: ("Added to Shelf", "Plan.pdf")),
            scene("compact-timer", timer: .running(until: tenFifty)),
            scene("compact-meeting", meetings: [catchUp]),
            scene("compact-large", timer: .paused(remaining: 724), largerText: true),
            scene("peek-timer", .peek, timer: .running(until: tenFifty), meetings: [catchUp], now: ten),
            scene("peek-also", .peek, timer: .finished(at: tenFifty), meetings: [catchUp]),
            scene("home-finished", .open(.home), timer: .finished(at: tenFifty)),
            scene("drop", draggedFiles: 1),
            scene("drop-2", draggedFiles: 2),
            scene("shelf-empty", .open(.shelf)),
            scene("shelf-files", .open(.shelf), shelf: files),
            scene("shelf-removed", .open(.shelf), shelf: files, removesOne: true),
            scene("shelf-large", .open(.shelf), shelf: files, largerText: true),
            scene("home-empty", .open(.home)),
            scene("home-empty-large", .open(.home), largerText: true),
            scene("timer-presets", .open(.timer)),
            scene("timer-presets-large", .open(.timer), largerText: true),
            scene("timer-custom", .open(.customTimer)),
            scene("timer-menu-bar", .open(.timer), isBelowMenuBar: true),
            scene("timer-running", .open(.timer), timer: .running(until: .now.addingTimeInterval(1380))),
            scene("timer-paused", .open(.timer), timer: .paused(remaining: 724)),
            scene("timer-finished", .open(.timer), timer: .finished(at: tenFifty)),
            scene("timer-ended", .open(.timer), hasEndedTimer: true),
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

        private static let files: [ShelfItem] = [
            ("Quarterly plan.pdf", "PDF", 1_240_000, .available), ("Photos", "Folder", nil, .available),
            ("Meeting notes.docx", "DOCX", 48_000, .missing),
        ].map { (name: String, kind: String, bytes: Int64?, status: ShelfItem.Status) in
            ShelfItem(
                id: UUID(), bookmark: Data(), name: name, kindLabel: kind, byteCount: bytes, status: status)
        }
        private static let ten = Date(timeIntervalSinceReferenceDate: 10 * 3600)
        private static let tenThirty = Date(timeIntervalSinceReferenceDate: 10.5 * 3600)
        private static let catchUp = Meeting(
            id: "a", title: "Team catch-up", start: tenThirty, end: tenThirty.addingTimeInterval(1800))
        private static let tenFifty = Date(timeIntervalSinceReferenceDate: 10 * 3600 + 50 * 60)
        private static let clock = ClockFormat(locale: Locale(identifier: "en_GB"), timeZone: .gmt)

        @MainActor
        private static func scene(
            _ name: String, _ presentation: Presentation = .closed,
            hud: (title: String, detail: String)? = nil,
            draggedFiles: Int? = nil, shelf: [ShelfItem] = [], removesOne: Bool = false,
            timer: FocusTimer.Phase? = nil, meetings: [Meeting] = [], now: Date = tenThirty,
            hasEndedTimer: Bool = false, largerText: Bool = false,
            isBelowMenuBar: Bool = false
        ) -> IslandScene {
            var state = IslandState()
            state.presentation = presentation
            state.settings.largerText = largerText
            state.hud = hud.map {
                Hud(symbol: .done, title: $0.title, detail: $0.detail, until: .distantFuture)
            }
            state.timer = timer.map { FocusTimer(kind: .focus, duration: 1500, phase: $0) }
            state.meetings = meetings
            state.draggedFiles = draggedFiles
            state.shelf.items = shelf
            if removesOne {
                _ = IslandReducer.reduce(&state, .shelf(.remove([shelf[0].id])), now: now)
            } else if let first = shelf.first {
                state.shelf.selection = [first.id]
            }
            state.glance = Glance(state, now: now)
            if hasEndedTimer {
                state.endedTimer = EndedTimer(
                    FocusTimer(kind: .focus, duration: 1500, phase: .paused(remaining: 600)))
            }
            // A common MacBook camera and screen, in points.
            let view = IslandView(
                state: state,
                camera: isBelowMenuBar ? .zero : CGSize(width: 200, height: 32),
                screen: CGSize(width: 1512, height: 982),
                isBelowMenuBar: isBelowMenuBar)
            return IslandScene(name: name, view: AnyView(view.environment(\.clock, clock)))
        }
    }
#endif
