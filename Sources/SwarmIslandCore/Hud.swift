// Implements: REQ-HOME-004
import Foundation

/// A short message that confirms an action of the user.
public struct Hud: Equatable, Sendable {
    public enum Symbol: Equatable, Sendable { case done, warning }

    static let duration: TimeInterval = 2.4

    public var symbol: Symbol
    public var title: String
    public var detail: String
    public var until: Date

    public init(symbol: Symbol, title: String, detail: String, until: Date) {
        self.symbol = symbol
        self.title = title
        self.detail = detail
        self.until = until
    }
}

extension IslandState {
    /// Call it only for an action of the user. An open island already shows the result.
    public mutating func confirm(_ symbol: Hud.Symbol, _ title: String, _ detail: String, now: Date) {
        guard !isLocked else { return }
        if case .open = presentation { return }
        hoverDeadline = nil  // After a drop the pointer is here, and Peek would replace the message.
        hud = Hud(symbol: symbol, title: title, detail: detail, until: now.addingTimeInterval(Hud.duration))
    }
}
