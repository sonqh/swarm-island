import Carbon.HIToolbox
import SwarmIslandCore
import Testing

@testable import SwarmIslandSystem

@MainActor
private final class FakeHotKeys: HotKeyRegistering {
    var status = noErr
    private(set) var calls: [String] = []
    private(set) var keys: [HotKey] = []
    private var pressed: (@MainActor () -> Void)?

    func register(_ key: HotKey, pressed: @escaping @MainActor () -> Void) -> OSStatus {
        calls.append("register")
        keys.append(key)
        if status == noErr { self.pressed = pressed }
        return status
    }

    func unregister() {
        calls.append("unregister")
        pressed = nil
    }

    func press() { pressed?() }
}

@MainActor
struct ShortcutTests {
    // Covers: REQ-UI-006
    @Test func theTwoChoicesAreSpaceWithOptionAndWithControl() {
        #expect(HotKey(.optionSpace).keyCode == 49)
        #expect(HotKey(.optionSpace).modifiers == UInt32(optionKey))
        #expect(HotKey(.controlOptionSpace).keyCode == 49)
        #expect(HotKey(.controlOptionSpace).modifiers == UInt32(controlKey | optionKey))
    }

    // Covers: REQ-UI-006
    @Test func aRegisteredShortcutReportsEachPress() {
        let keys = FakeHotKeys()
        var presses = 0
        let shortcut = Shortcut(registrar: keys) { presses += 1 }

        #expect(shortcut.use(.optionSpace) == .registered)
        keys.press()
        keys.press()

        #expect(shortcut.registration == .registered)
        #expect(keys.keys == [HotKey(.optionSpace)])
        #expect(presses == 2)
    }

    // Covers: SCN-UI-006-3
    @Test func aRefusalKeepsTheReasonAndTheOtherChoiceStillWorks() {
        let keys = FakeHotKeys()
        keys.status = OSStatus(eventHotKeyExistsErr)
        let shortcut = Shortcut(registrar: keys) {}

        #expect(shortcut.use(.optionSpace) == .unavailable(OSStatus(eventHotKeyExistsErr)))
        #expect(shortcut.registration == .unavailable(OSStatus(eventHotKeyExistsErr)))

        keys.status = noErr
        #expect(shortcut.use(.controlOptionSpace) == .registered)
        #expect(shortcut.registration == .registered)
    }

    // Covers: REQ-UI-006
    @Test func aChangeReleasesTheOldKeysFirst() {
        let keys = FakeHotKeys()
        let shortcut = Shortcut(registrar: keys) {}
        shortcut.use(.optionSpace)

        shortcut.use(.controlOptionSpace)

        #expect(keys.calls.suffix(2) == ["unregister", "register"])
        #expect(keys.keys.last == HotKey(.controlOptionSpace))
    }

    // Covers: SCN-RES-001-2
    // Stopped: Shortcut
    @Test func stopReleasesTheKeys() {
        let keys = FakeHotKeys()
        var presses = 0
        let shortcut = Shortcut(registrar: keys) { presses += 1 }
        shortcut.use(.optionSpace)

        shortcut.stop()
        keys.press()

        #expect(keys.calls.last == "unregister")
        #expect(shortcut.registration == nil)
        #expect(presses == 0)
    }

    // The real registrar. Carbon refuses the same keys a second time in one process.
    // Covers: SCN-UI-006-3
    @Test func carbonRegistersAndRefusesAndReleases() {
        let first = CarbonHotKeys()
        let second = CarbonHotKeys()
        defer {
            first.unregister()
            second.unregister()
        }
        let key = HotKey(.controlOptionSpace)

        #expect(first.register(key) {} == noErr)
        #expect(second.register(key) {} == OSStatus(eventHotKeyExistsErr))
        first.unregister()
        #expect(second.register(key) {} == noErr)
    }

    // The handler of Carbon holds the registrar. So a registrar that goes away has no handler left.
    // Covers: SCN-RES-001-2
    @Test func carbonLetsGoOfTheRegistrarOnRelease() {
        weak var released: CarbonHotKeys?
        do {
            let keys = CarbonHotKeys()
            released = keys
            #expect(keys.register(HotKey(.optionSpace)) {} == noErr)
            #expect(keys.register(HotKey(.controlOptionSpace)) {} == noErr)
            keys.unregister()
        }
        #expect(released == nil)
    }

    // A real Carbon event, sent to the target that macOS uses for a press.
    // Covers: REQ-UI-006
    @Test func carbonDeliversAPressToItsOwnerOnly() throws {
        let first = CarbonHotKeys()
        let second = CarbonHotKeys()
        defer {
            first.unregister()
            second.unregister()
        }
        var presses: [String] = []
        #expect(first.register(HotKey(.optionSpace)) { presses.append("first") } == noErr)
        #expect(second.register(HotKey(.controlOptionSpace)) { presses.append("second") } == noErr)

        try press(first.keyID)
        try press(second.keyID)
        first.unregister()
        try press(first.keyID)

        #expect(presses == ["first", "second"])
    }
}

private func press(_ key: EventHotKeyID) throws {
    var event: EventRef?
    CreateEvent(nil, OSType(kEventClassKeyboard), UInt32(kEventHotKeyPressed), 0, 0, &event)
    let created = try #require(event)
    defer { ReleaseEvent(created) }
    var key = key
    SetEventParameter(
        created, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID),
        MemoryLayout<EventHotKeyID>.size, &key)
    SendEventToEventTarget(created, GetEventDispatcherTarget())
}
