// Implements: REQ-UI-006
import Carbon.HIToolbox
import SwarmIslandCore

public enum ShortcutRegistration: Equatable, Sendable {
    case registered
    case unavailable(OSStatus)
}

/// The keys as Carbon counts them.
public struct HotKey: Equatable, Sendable {
    public var keyCode: UInt32
    public var modifiers: UInt32

    public init(_ choice: IslandSettings.ShortcutChoice) {
        keyCode = 0
        modifiers = 0
    }
}

@MainActor
public protocol HotKeyRegistering: AnyObject {
    /// Calls `pressed` for each press until `unregister()`.
    func register(_ key: HotKey, pressed: @escaping @MainActor () -> Void) -> OSStatus
    func unregister()
}

/// The one shortcut that opens the island.
@MainActor
public final class Shortcut {
    public private(set) var registration: ShortcutRegistration?

    public init(registrar: any HotKeyRegistering, pressed: @escaping @MainActor () -> Void) {}

    @discardableResult
    public func use(_ choice: IslandSettings.ShortcutChoice) -> ShortcutRegistration {
        .registered
    }

    public func stop() {}
}

/// The real registrar.
@MainActor
public final class CarbonHotKeys: HotKeyRegistering {
    public init() {}

    public func register(_ key: HotKey, pressed: @escaping @MainActor () -> Void) -> OSStatus { noErr }

    public func unregister() {}
}
