// Implements: REQ-UI-001
import Foundation

public enum Screen: String, Equatable, Sendable {
    case home
}

public enum Presentation: Equatable, Sendable {
    case closed, peek
    case open(Screen)
}

public struct IslandSettings: Codable, Equatable, Sendable {
    public enum ShortcutChoice: String, Codable, Sendable { case optionSpace, controlOptionSpace }
    public enum Placement: String, Codable, Sendable { case automatic, menuBar }

    public var shortcut = ShortcutChoice.optionSpace
    public var placement = Placement.automatic
    public var largerText = false
    public var privateMode = false
    public var quietMode = false

    public init() {}
}

public struct IslandState: Equatable, Sendable {
    public var presentation: Presentation = .closed
    public var pointerInside = false
    public var hoverDeadline: Date?
    public var ignoresHoverUntilExit = false
    public var isLocked = false
    public var awaitingSystemPrompt = false
    public var settings = IslandSettings()

    public init() {}
}

public enum IslandEvent: Equatable, Sendable {
    case pointerEntered, pointerExited, clicked, shortcut, escape, back
    case lostKeyboard
    case show(Screen)
    case deadline
    case locked, unlocked, displayChanged, clockChanged
    case settingsChanged(IslandSettings)
}

public enum IslandEffect: Equatable, Sendable {
    case takeKeyboard, returnKeyboard
    case saveSettings(IslandSettings)
    case announce(String)
}
