// Implements: REQ-UI-001
import Foundation

public enum Screen: String, Equatable, Sendable {
    case home, shelf, timer, today
    /// The form for a custom time, on top of the Timer screen.
    case customTimer

    public var parent: Screen? {
        switch self {
        case .home: nil
        case .shelf, .timer, .today: .home
        case .customTimer: .timer
        }
    }
}

public enum Presentation: Equatable, Sendable {
    case closed, peek
    case open(Screen)
}

public struct IslandSettings: Codable, Equatable, Sendable {
    public enum ShortcutChoice: String, Codable, Sendable { case optionSpace, controlOptionSpace }
    public enum Placement: String, Codable, Sendable { case automatic, menuBar }
    public enum ClosedIsland: String, Codable, Sendable { case automatic, music, meeting, timer }

    public var shortcut = ShortcutChoice.optionSpace
    public var placement = Placement.automatic
    public var closedIsland = ClosedIsland.automatic
    public var largerText = false
    public var privateMode = false
    public var quietMode = false

    public init() {}

    /// A key that an older version did not save gets its default.
    public init(from decoder: any Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        shortcut = try values.decodeIfPresent(ShortcutChoice.self, forKey: .shortcut) ?? shortcut
        placement = try values.decodeIfPresent(Placement.self, forKey: .placement) ?? placement
        closedIsland = try values.decodeIfPresent(ClosedIsland.self, forKey: .closedIsland) ?? closedIsland
        largerText = try values.decodeIfPresent(Bool.self, forKey: .largerText) ?? largerText
        privateMode = try values.decodeIfPresent(Bool.self, forKey: .privateMode) ?? privateMode
        quietMode = try values.decodeIfPresent(Bool.self, forKey: .quietMode) ?? quietMode
    }
}

public struct IslandState: Equatable, Sendable {
    public var presentation: Presentation = .closed
    public var pointerInside = false
    public var hoverDeadline: Date?
    public var ignoresHoverUntilExit = false
    public var isLocked = false
    public var awaitingSystemPrompt = false
    public var settings = IslandSettings()
    public var hud: Hud?
    /// The number of files in a drag over the island.
    public var draggedFiles: Int?
    public var timer: FocusTimer?
    public var endedTimer: EndedTimer?
    public var shelf = Shelf()
    public var calendarAccess = CalendarAccess.undecided
    public var calendarReads = CalendarReads()
    public var meetings: [Meeting] = []
    public var joinedMeeting: Meeting.ID?
    /// The event whose details Today shows.
    public var viewedMeeting: Meeting.ID?
    /// The next moment that changes the choice of a meeting. The reducer derives it.
    public var meetingDeadline: Date?
    /// The reducer derives it from the timer, the meetings and the settings.
    public var glance = Glance()
    /// The rows of Next. Home chooses them when it opens, and they stay until Home closes.
    public var next: [NextItem] = []

    public init() {}

    public var isDropTarget: Bool { draggedFiles != nil }

    /// The state without what the island never shows. Two equal ones need no new drawing.
    public var visible: IslandState {
        var state = self
        state.pointerInside = false
        state.hoverDeadline = nil
        state.ignoresHoverUntilExit = false
        state.isLocked = false
        state.awaitingSystemPrompt = false
        state.meetingDeadline = nil
        state.calendarReads = CalendarReads()
        return state
    }
}

public enum IslandEvent: Equatable, Sendable {
    case pointerEntered, pointerExited, clicked, shortcut, escape, back
    case lostKeyboard
    case show(Screen)
    case deadline
    case locked, unlocked, displayChanged, clockChanged
    case settingsChanged(IslandSettings)
    case timer(TimerEvent)
    case shelf(ShelfEvent)
    case meetings(MeetingEvent)
    /// A panel or a picker of macOS takes the keyboard for a moment.
    case promptOpened
    case promptClosed(returnsKeyboard: Bool)
    case dragEntered(files: Int)
    case dragExited
}

public enum IslandEffect: Equatable, Sendable {
    case takeKeyboard, returnKeyboard
    /// Closes the panel or the picker of macOS that the island opened.
    case cancelPrompt
    case open(URL)
    /// Lets macOS ask the user. The answer ends with `promptClosed` and `changed`.
    case askForCalendar
    case readCalendar
    case saveSettings(IslandSettings)
    case announce(String)
}
