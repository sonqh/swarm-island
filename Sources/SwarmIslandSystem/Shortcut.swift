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
        keyCode = UInt32(kVK_Space)
        modifiers =
            switch choice {
            case .optionSpace: UInt32(optionKey)
            case .controlOptionSpace: UInt32(controlKey | optionKey)
            }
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
    /// Nil before the first choice and after `stop()`.
    public private(set) var registration: ShortcutRegistration?
    /// The last choice, also when macOS refused it.
    public private(set) var choice: IslandSettings.ShortcutChoice?
    private let registrar: any HotKeyRegistering
    private let pressed: @MainActor () -> Void

    public init(registrar: any HotKeyRegistering, pressed: @escaping @MainActor () -> Void) {
        self.registrar = registrar
        self.pressed = pressed
    }

    @discardableResult
    public func use(_ choice: IslandSettings.ShortcutChoice) -> ShortcutRegistration {
        self.choice = choice
        registrar.unregister()
        let status = registrar.register(HotKey(choice), pressed: pressed)
        let result: ShortcutRegistration = status == noErr ? .registered : .unavailable(status)
        registration = result
        return result
    }

    public func stop() {
        registrar.unregister()
        registration = nil
    }
}

/// The real registrar. It needs no permission and hears only its own keys.
@MainActor
public final class CarbonHotKeys: HotKeyRegistering {
    private static let signature: OSType = 0x5357_4953  // "SWIS"
    private static var lastID: UInt32 = 0

    private var hotKey: EventHotKeyRef?
    private var handler: EventHandlerRef?
    private var id: UInt32 = 0
    private var pressed: @MainActor () -> Void = {}

    var keyID: EventHotKeyID { EventHotKeyID(signature: Self.signature, id: id) }

    public init() {}

    public func register(_ key: HotKey, pressed: @escaping @MainActor () -> Void) -> OSStatus {
        unregister()
        Self.lastID += 1
        id = Self.lastID
        self.pressed = pressed

        var event = EventTypeSpec(
            eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        // The handler owns this object until `unregister()`, so its pointer can never dangle.
        let context = Unmanaged.passRetained(self)
        var status = InstallEventHandler(
            GetEventDispatcherTarget(), hotKeyHandler, 1, &event, context.toOpaque(), &handler)
        if status != noErr {
            context.release()
        } else {
            // macOS refuses keys of another app only when both apps ask for them exclusively.
            status = RegisterEventHotKey(
                key.keyCode, key.modifiers, keyID,
                GetEventDispatcherTarget(), OptionBits(kEventHotKeyExclusive), &hotKey)
        }
        if status != noErr { unregister() }
        return status
    }

    public func unregister() {
        if let hotKey { UnregisterEventHotKey(hotKey) }
        hotKey = nil
        pressed = {}
        if let handler {
            self.handler = nil
            if RemoveEventHandler(handler) == noErr { Unmanaged.passUnretained(self).release() }
        }
    }

    /// False when the keys belong to another registration of this process.
    fileprivate func receive(_ pressedKey: EventHotKeyID) -> Bool {
        guard hotKey != nil, pressedKey.signature == Self.signature, pressedKey.id == id else { return false }
        pressed()
        return true
    }
}

/// Carbon calls this on the main thread.
private func hotKeyHandler(
    _: EventHandlerCallRef?, event: EventRef?, context: UnsafeMutableRawPointer?
) -> OSStatus {
    var key = EventHotKeyID()
    let status = GetEventParameter(
        event, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID), nil,
        MemoryLayout<EventHotKeyID>.size, nil, &key)
    guard status == noErr, let context else { return OSStatus(eventNotHandledErr) }
    let owner = Unmanaged<CarbonHotKeys>.fromOpaque(context).takeUnretainedValue()
    let handled = MainActor.assumeIsolated { owner.receive(key) }
    return handled ? noErr : OSStatus(eventNotHandledErr)
}
