#if DEBUG
    import SwarmIslandCore
    import SwiftUI

    /// One picture of the island for review. `SnapshotTests` renders each one.
    struct IslandScene {
        let name: String
        let view: AnyView

        /// What Private mode must hide.
        static let personalTexts = [
            "Team catch-up", "Daily standup", "Design review", "Room 4", "Quarterly plan", "Photos",
            "Meeting notes", "Plan.pdf",
        ]

        @MainActor static let all: [IslandScene] = scenes(isPrivate: false)

        @MainActor static func scenes(isPrivate: Bool) -> [IslandScene] {
            [
                scene(isPrivate, "idle", .closed),
                scene(isPrivate, "peek", .peek),
                scene(isPrivate, "hud", drops: true),
                scene(isPrivate, "compact-timer", timer: .running(until: tenFifty)),
                scene(isPrivate, "compact-meeting", meetings: [catchUp]),
                scene(isPrivate, "compact-large", timer: .paused(remaining: 724), largerText: true),
                scene(
                    isPrivate, "peek-timer", .peek, timer: .running(until: tenFifty), meetings: [catchUp],
                    now: ten),
                scene(isPrivate, "peek-also", .peek, timer: .finished(at: tenFifty), meetings: [catchUp]),
                scene(isPrivate, "home-finished", .open(.home), timer: .finished(at: tenFifty)),
                scene(isPrivate, "drop", draggedFiles: 1),
                scene(isPrivate, "drop-2", draggedFiles: 2),
                scene(isPrivate, "shelf-empty", .open(.shelf)),
                scene(isPrivate, "shelf-files", .open(.shelf), shelf: files),
                scene(isPrivate, "shelf-removed", .open(.shelf), shelf: files, removesOne: true),
                scene(isPrivate, "shelf-large", .open(.shelf), shelf: files, largerText: true),
                scene(isPrivate, "home-empty", .open(.home)),
                scene(isPrivate, "home-calendar-ask", .open(.home), access: .undecided),
                scene(isPrivate, "home-calendar-off", .open(.home), access: .refused),
                scene(isPrivate, "home-meeting", .open(.home), meetings: day, now: ten),
                scene(isPrivate, "home-meeting-joined", .open(.home), meetings: day, joined: "a"),
                scene(
                    isPrivate, "home-meeting-large", .open(.home), meetings: day, now: ten, largerText: true),
                scene(isPrivate, "home-event", .open(.home), meetings: [day[2]], now: ten),
                scene(isPrivate, "peek-event", .peek, meetings: [day[2]], now: day[2].start),
                scene(isPrivate, "today", .open(.today), meetings: day),
                scene(isPrivate, "today-event", .open(.today), meetings: day, viewed: "b"),
                scene(isPrivate, "home-empty-large", .open(.home), largerText: true),
                scene(isPrivate, "timer-presets", .open(.timer)),
                scene(isPrivate, "timer-presets-large", .open(.timer), largerText: true),
                scene(isPrivate, "timer-custom", .open(.customTimer)),
                scene(isPrivate, "timer-menu-bar", .open(.timer), isBelowMenuBar: true),
                scene(
                    isPrivate, "timer-running", .open(.timer),
                    timer: .running(until: .now.addingTimeInterval(1380))),
                scene(isPrivate, "timer-paused", .open(.timer), timer: .paused(remaining: 724)),
                scene(isPrivate, "timer-finished", .open(.timer), timer: .finished(at: tenFifty)),
                scene(isPrivate, "timer-ended", .open(.timer), hasEndedTimer: true),
                scene(isPrivate, "home-menu-bar", .open(.home), isBelowMenuBar: true),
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
        }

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
        private static let day: [Meeting] = [
            Meeting(
                id: "0", title: "Daily standup", start: ten.addingTimeInterval(-3600),
                end: ten.addingTimeInterval(-2700), join: zoom),
            Meeting(
                id: "a", title: "Team catch-up", start: tenThirty, end: tenThirty.addingTimeInterval(1800),
                join: zoom),
            Meeting(
                id: "b", title: "Design review", start: ten.addingTimeInterval(4 * 3600),
                end: ten.addingTimeInterval(5 * 3600), place: "Room 4"),
        ]
        private static let zoom = JoinLink(service: "Zoom", url: URL(filePath: "/zoom"))
        private static let tenFifty = Date(timeIntervalSinceReferenceDate: 10 * 3600 + 50 * 60)
        private static let clock = ClockFormat(locale: Locale(identifier: "en_GB"), timeZone: .gmt)

        @MainActor
        private static func scene(
            _ isPrivate: Bool, _ name: String, _ presentation: Presentation = .closed,
            drops: Bool = false,
            draggedFiles: Int? = nil, shelf: [ShelfItem] = [], removesOne: Bool = false,
            timer: FocusTimer.Phase? = nil, access: CalendarAccess = .granted,
            meetings: [Meeting] = [], joined: Meeting.ID? = nil, viewed: Meeting.ID? = nil,
            now: Date = tenThirty,
            hasEndedTimer: Bool = false, largerText: Bool = false,
            isBelowMenuBar: Bool = false
        ) -> IslandScene {
            var state = IslandState()
            state.presentation = presentation
            state.settings.largerText = largerText
            state.settings.privateMode = isPrivate
            if drops {
                let file = ShelfItem(
                    id: UUID(), bookmark: Data(), name: "Plan.pdf", kindLabel: "PDF", byteCount: 1,
                    status: .available)
                _ = IslandReducer.reduce(
                    &state, .shelf(.dropped([file], duplicates: 0, rejected: 0)), now: now)
            }
            state.timer = timer.map { FocusTimer(kind: .focus, duration: 1500, phase: $0) }
            state.calendarAccess = access
            state.meetings = meetings
            state.joinedMeeting = joined
            state.viewedMeeting = viewed
            state.draggedFiles = draggedFiles
            state.shelf.items = shelf
            if removesOne {
                _ = IslandReducer.reduce(&state, .shelf(.remove([shelf[0].id])), now: now)
            } else if let first = shelf.first {
                state.shelf.selection = [first.id]
            }
            state.glance = Glance(state, now: now)
            if presentation == .open(.home), let next = state.glance.next {
                state.next = [NextItem(id: Meetings.itemID(next), rank: .nextMeeting, order: 0)]
            }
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
