import Foundation
import SwarmIslandCore
import Testing

@testable import SwarmIslandSystem

@MainActor
private final class FakeLoginItem: LoginItemService {
    struct Refusal: Error {}

    var state = LoginItemState.off
    /// What macOS answers to a registration.
    var answer = LoginItemState.on
    var refuses = false

    func register() throws {
        state = answer
        if refuses { throw Refusal() }
    }

    func unregister() throws {
        if refuses { throw Refusal() }
        state = .off
    }

    func openSystemSettings() {}
}

@MainActor
struct SettingsTests {
    /// A domain of its own, so that a test never reads or changes the real settings.
    private func withDefaults(_ body: (UserDefaults) throws -> Void) throws {
        let name = "SettingsTests.\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: name))
        defer { defaults.removePersistentDomain(forName: name) }
        try body(defaults)
    }

    private var changed: IslandSettings {
        var settings = IslandSettings()
        settings.shortcut = .controlOptionSpace
        settings.placement = .menuBar
        settings.largerText = true
        settings.privateMode = true
        settings.quietMode = true
        settings.closedIsland = .timer
        return settings
    }

    // Covers: REQ-UI-010
    @Test func savedSettingsComeBack() throws {
        try withDefaults { defaults in
            SettingsStore(defaults: defaults).save(changed)

            #expect(SettingsStore(defaults: defaults).load() == changed)
            #expect(defaults.data(forKey: "settings.v1") != nil)
        }
    }

    // Covers: SCN-UI-010-1
    @Test(arguments: ["{not json", "[]", #"{"shortcut":"unknown"}"#, #"{"largerText":"yes"}"#])
    func damagedDataGivesTheDefaultsAndTheNextChangeReplacesIt(text: String) throws {
        try withDefaults { defaults in
            defaults.set(Data(text.utf8), forKey: "settings.v1")
            let store = SettingsStore(defaults: defaults)
            #expect(store.load() == IslandSettings())

            store.save(changed)

            #expect(store.load() == changed)
        }
    }

    // Covers: REQ-UI-010
    @Test func withoutDataTheDefaultsApply() throws {
        try withDefaults { defaults in
            #expect(SettingsStore(defaults: defaults).load() == IslandSettings())
        }
    }

    // An older version of the app saved fewer keys.
    // Covers: REQ-UI-010
    @Test func aMissingKeyGetsItsDefaultAndKeepsTheOthers() throws {
        try withDefaults { defaults in
            defaults.set(Data(#"{"privateMode":true}"#.utf8), forKey: "settings.v1")
            var expected = IslandSettings()
            expected.privateMode = true

            #expect(SettingsStore(defaults: defaults).load() == expected)
        }
    }

    // Covers: REQ-UI-010
    @Test func theLoginItemGoesOnAndOff() {
        let item = FakeLoginItem()

        #expect(item.set(true) == .on)
        #expect(item.set(false) == .off)
    }

    // macOS reports the missing approval as an error too.
    // Covers: SCN-UI-010-2
    @Test func theLoginItemReportsAMissingApproval() {
        let item = FakeLoginItem()
        item.answer = .needsApproval
        item.refuses = true

        #expect(item.set(true) == .needsApproval)
    }

    // Covers: REQ-UI-010
    @Test func aRefusedChangeShowsWhatMacOSStillSays() {
        let item = FakeLoginItem()
        item.state = .on
        item.refuses = true

        #expect(item.set(false) == .on)
    }
}
