import AppKit
import Carbon.HIToolbox
import SwarmIslandCore
import SwarmIslandSystem
import Testing

@testable import SwarmIslandApp

@MainActor
private final class FakeDisplays: DisplayReading {
    var camera = CGRect(x: 412, y: 736, width: 200, height: 32)

    func geometry() -> DisplayGeometry? {
        DisplayGeometry(screen: CGRect(x: 0, y: 0, width: 1024, height: 768), camera: camera)
    }
}

@MainActor
private final class FakeHotKeys: HotKeyRegistering {
    /// The keys that another app owns.
    var taken: [HotKey] = []
    private(set) var current: HotKey?
    private(set) var registrations = 0

    func register(_ key: HotKey, pressed: @escaping @MainActor () -> Void) -> OSStatus {
        registrations += 1
        guard !taken.contains(key) else { return OSStatus(eventHotKeyExistsErr) }
        current = key
        return noErr
    }

    func unregister() { current = nil }
}

@MainActor
private final class FakeLoginItem: LoginItemService {
    var state = LoginItemState.off
    private(set) var opened = 0

    func register() throws { state = .needsApproval }
    func unregister() throws { state = .off }
    func openSystemSettings() { opened += 1 }
}

/// The whole app with a Mac that the test controls.
@MainActor
private final class Harness {
    let name = "SettingsTests.\(UUID().uuidString)"
    let defaults: UserDefaults
    let displays = FakeDisplays()
    let keys = FakeHotKeys()
    let loginItem = FakeLoginItem()
    let notifications = NotificationCenter()
    private(set) var app: AppDelegate

    init(taken: [HotKey] = []) throws {
        _ = NSApplication.shared  // CI has no running app.
        NSApp.setActivationPolicy(.accessory)
        defaults = try #require(UserDefaults(suiteName: name))
        keys.taken = taken
        app = AppDelegate(
            settingsStore: SettingsStore(defaults: defaults), displays: displays, hotKeys: keys,
            loginItem: loginItem, notifications: notifications)
        app.start()
    }

    func restart() {
        app.stop()
        app = AppDelegate(
            settingsStore: SettingsStore(defaults: defaults), displays: displays, hotKeys: keys,
            loginItem: loginItem, notifications: notifications)
        app.start()
    }

    func stop() {
        app.stop()
        defaults.removePersistentDomain(forName: name)
    }
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct SettingsTests {
        // Covers: REQ-UI-010
        @Test func aChangeTakesEffectAtOnceAndSurvivesARestart() throws {
            let harness = try Harness()
            defer { harness.stop() }
            var settings = harness.app.settingsWindow.content.settings
            settings.largerText = true
            settings.shortcut = .controlOptionSpace

            harness.app.settingsWindow.content.onChange(settings)

            #expect(harness.app.settingsWindow.content.settings == settings)
            #expect(harness.keys.current == HotKey(.controlOptionSpace))

            harness.restart()

            #expect(harness.app.store.state.settings == settings)
            #expect(harness.keys.current == HotKey(.controlOptionSpace))
        }

        // Covers: REQ-UI-010
        @Test func anotherSettingDoesNotRegisterTheShortcutAgain() throws {
            let harness = try Harness()
            defer { harness.stop() }
            var settings = IslandSettings()
            settings.quietMode = true

            harness.app.settingsWindow.content.onChange(settings)

            #expect(harness.app.store.state.settings.quietMode)
            #expect(harness.keys.registrations == 1)
        }

        // Covers: SCN-UI-006-3
        @Test func aShortcutInUseIsNamedAndTheOtherOneSolvesIt() throws {
            let harness = try Harness(taken: [HotKey(.optionSpace)])
            defer { harness.stop() }
            #expect(harness.app.settingsWindow.content.refusedShortcut == .optionSpace)

            var settings = harness.app.settingsWindow.content.settings
            settings.shortcut = .controlOptionSpace
            harness.app.settingsWindow.content.onChange(settings)

            #expect(harness.app.settingsWindow.content.refusedShortcut == nil)
            #expect(harness.keys.current == HotKey(.controlOptionSpace))
        }

        // Covers: SCN-UI-010-2
        @Test func theWindowShowsTheLoginItemOfMacOSEachTimeItOpens() throws {
            let harness = try Harness()
            defer { harness.stop() }
            let window = harness.app.settingsWindow
            window.show()
            #expect(window.window.isVisible)
            #expect(window.content.loginItem == .off)

            window.content.onLoginItem(true)
            #expect(window.content.loginItem == .needsApproval)
            window.content.onOpenLoginItems()
            #expect(harness.loginItem.opened == 1)

            harness.loginItem.state = .on
            window.show()
            #expect(window.content.loginItem == .on)
        }

        // Covers: REQ-UI-006
        @Test func settingsTakesTheKeyboardFromTheIslandAndGivesItBack() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let previous = NSWorkspace.shared.frontmostApplication?.processIdentifier
            let own = NSRunningApplication.current.processIdentifier
            harness.app.store.send(.clicked)
            #expect(harness.app.panel.isKeyWindow)

            harness.app.presenter.onSettings()

            let window = harness.app.settingsWindow.window
            #expect(!harness.app.panel.isKeyWindow)
            // macOS lets an app become active only after a click of the user. This stands in for it.
            NSApp.activate(ignoringOtherApps: true)
            await wait(until: { NSRunningApplication.current.isActive })
            #expect(NSRunningApplication.current.isActive)
            await wait(until: { window.isKeyWindow })
            #expect(window.isKeyWindow)
            #expect(harness.app.store.state.presentation == .closed)
            #expect(harness.app.panel.isVisible)

            window.performClose(nil)

            #expect(!window.isVisible)
            await wait(until: { NSWorkspace.shared.frontmostApplication?.processIdentifier != own })
            #expect(NSWorkspace.shared.frontmostApplication?.processIdentifier == previous)
        }

        // The app has no menu that could offer the key.
        // Covers: REQ-UI-010
        @Test func commandWClosesTheWindow() throws {
            let harness = try Harness()
            defer { harness.stop() }
            let window = harness.app.settingsWindow
            window.show()
            let key = try #require(
                NSEvent.keyEvent(
                    with: .keyDown, location: .zero, modifierFlags: .command, timestamp: 0,
                    windowNumber: window.window.windowNumber, context: nil, characters: "w",
                    charactersIgnoringModifiers: "w", isARepeat: false, keyCode: UInt16(kVK_ANSI_W)))

            #expect(window.window.performKeyEquivalent(with: key))

            #expect(!window.window.isVisible)
        }

        // Settings is a normal window. The panel stays the only one without the app.
        // Covers: REQ-UI-010
        @Test func theWindowIsANormalOneAndClosesWithTheApp() throws {
            let harness = try Harness()
            let window = harness.app.settingsWindow
            window.show()

            #expect(window.window.styleMask.contains([.titled, .closable]))
            #expect(window.window.level == .normal)
            #expect(!window.window.isReleasedWhenClosed)
            #expect(window.window.canBecomeKey)

            harness.stop()

            #expect(!window.window.isVisible)
        }

        // Covers: REQ-UI-003
        @Test func aScreenChangeOfMacOSClosesTheIslandAndMovesThePanel() throws {
            let harness = try Harness()
            defer { harness.stop() }
            harness.app.store.send(.clicked)

            harness.displays.camera = CGRect(x: 422, y: 736, width: 180, height: 32)
            harness.notifications.post(
                name: NSApplication.didChangeScreenParametersNotification, object: nil)

            #expect(harness.app.store.state.presentation == .closed)
            #expect(harness.app.panel.frame == CGRect(x: 422, y: 736, width: 180, height: 32))
        }
    }
}
