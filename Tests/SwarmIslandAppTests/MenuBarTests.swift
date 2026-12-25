import AppKit
import SwarmIslandCore
import SwarmIslandSystem
import SwarmIslandTestSupport
import Testing

@testable import SwarmIslandApp

private let display = CGRect(x: 0, y: 0, width: 1024, height: 768)

@MainActor
private struct NoCamera: DisplayReading {
    func geometry() -> DisplayGeometry? { DisplayGeometry(screen: display, camera: nil) }
}

@MainActor
private final class Harness {
    let time = FakeTime()
    let panel: IslandPanel
    var effects: [IslandEffect] = []
    var settings = 0
    var updateChecks = 0
    var quits = 0
    var menus: [NSMenu] = []
    var anchor: MenuBarItem.Anchor? = MenuBarItem.Anchor(
        entry: CGRect(x: 900, y: 744, width: 30, height: 24), screen: display)

    /// The state at the start.
    let state: IslandState
    private(set) lazy var store: IslandStore = IslandStore(state: state, time: time, scheduler: time) {
        [unowned self] in
        effects.append($0)
        presenter.perform($0)
    }
    private(set) lazy var presenter: PanelPresenter = PanelPresenter(
        store: store, panel: panel, displays: NoCamera(), anchor: { [unowned self] in anchor },
        pointer: { .zero })
    private(set) lazy var item: MenuBarItem = MenuBarItem(
        store: store, onSettings: { [unowned self] in settings += 1 },
        onCheckForUpdates: { [unowned self] in updateChecks += 1 }, quit: { [unowned self] in quits += 1 },
        showMenu: { [unowned self] in menus.append($0) })

    init(_ state: IslandState = IslandState()) {
        self.state = state
        _ = NSApplication.shared  // CI has no running app.
        NSApp.setActivationPolicy(.accessory)
        panel = IslandPanel()
        _ = presenter
        _ = item
    }

    func stop() {
        presenter.stop()
        item.stop()
    }

    func choose(_ title: String) throws {
        let menu = item.menu()
        let index = menu.indexOfItem(withTitle: title)
        // AppKit stops the whole test run for an index of -1.
        try #require(index >= 0)
        menu.performActionForItem(at: index)
    }
}

@MainActor
private func click(_ type: NSEvent.EventType, flags: NSEvent.ModifierFlags = []) throws -> NSEvent {
    try #require(
        NSEvent.mouseEvent(
            with: type, location: .zero, modifierFlags: flags, timestamp: 0, windowNumber: 0, context: nil,
            eventNumber: 0, clickCount: 1, pressure: 0))
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct MenuBarTests {
        // Covers: REQ-UI-008
        @Test func theEntryHasASymbolAndAName() throws {
            let harness = Harness()
            defer { harness.stop() }
            let button = try #require(harness.item.statusItem.button)

            #expect(button.image?.isTemplate == true)
            #expect(button.accessibilityLabel() == "SwarmIsland")
            #expect(button.action != nil)
        }

        // Covers: REQ-UI-008
        @Test func aClickOpensHomeAndNoMenu() throws {
            let harness = Harness()
            defer { harness.stop() }

            harness.item.click(try click(.leftMouseUp))

            #expect(harness.store.state.presentation == .open(.home))
            #expect(harness.menus.isEmpty)
        }

        // Covers: REQ-UI-008
        @Test func aRightClickOrAControlClickOpensTheMenuOnly() throws {
            let harness = Harness()
            defer { harness.stop() }

            harness.item.click(try click(.rightMouseUp))
            harness.item.click(try click(.leftMouseUp, flags: .control))

            // The call returns the events that the button had before.
            let events = harness.item.statusItem.button?.sendAction(on: [])
            #expect(events == Int(NSEvent.EventTypeMask([.leftMouseUp, .rightMouseUp]).rawValue))
            #expect(harness.menus.count == 2)
            #expect(harness.store.state.presentation == .closed)
        }

        // VoiceOver presses the button while the current event is one of its own keys, which contain Control.
        // Covers: REQ-UI-008
        @Test func aPressWithoutTheMouseOpensHome() throws {
            let harness = Harness()
            defer { harness.stop() }
            let key = try #require(
                NSEvent.keyEvent(
                    with: .keyDown, location: .zero, modifierFlags: [.control, .option], timestamp: 0,
                    windowNumber: 0, context: nil, characters: " ", charactersIgnoringModifiers: " ",
                    isARepeat: false, keyCode: 49))

            harness.item.click(key)

            #expect(harness.menus.isEmpty)
            #expect(harness.store.state.presentation == .open(.home))
        }

        // Covers: REQ-UI-008, REQ-REL-002
        @Test func theMenuHasItsEntriesInOrder() {
            let harness = Harness()
            defer { harness.stop() }

            let titles = harness.item.menu().items.filter { !$0.isSeparatorItem }.map(\.title)

            #expect(
                titles == [
                    "Settings…", "Check for Updates…", "Private mode", "Quiet mode", "Quit SwarmIsland",
                ])
        }

        // Covers: REQ-UI-008
        @Test func eachModeShowsItsMarkAndSwitchesAlone() throws {
            let harness = Harness()
            defer { harness.stop() }
            func marks() -> [NSControl.StateValue?] {
                ["Private mode", "Quiet mode"].map { harness.item.menu().item(withTitle: $0)?.state }
            }
            #expect(marks() == [.off, .off])

            try harness.choose("Private mode")
            #expect(marks() == [.on, .off])
            #expect(harness.store.state.settings.privateMode)

            try harness.choose("Quiet mode")
            #expect(marks() == [.on, .on])

            try harness.choose("Private mode")
            #expect(marks() == [.off, .on])
            #expect(harness.effects.count == 3)
            #expect(harness.effects.last == .saveSettings(harness.store.state.settings))
        }

        // Covers: SCN-UI-008-2
        @Test func settingsAndQuitCallTheirOwner() throws {
            let harness = Harness()
            defer { harness.stop() }

            try harness.choose("Settings…")
            try harness.choose("Quit SwarmIsland")

            #expect(harness.settings == 1)
            #expect(harness.quits == 1)
            #expect(harness.updateChecks == 0)
        }

        // Covers: SCN-REL-002-3
        @Test func onlyItsEntryAsksForTheUpdateCheck() throws {
            let harness = Harness()
            defer { harness.stop() }
            _ = harness.item.menu()
            #expect(harness.updateChecks == 0)

            try harness.choose("Check for Updates…")

            #expect(harness.updateChecks == 1)
            #expect(harness.settings == 0)
            #expect(harness.quits == 0)
        }

        // Covers: SCN-UI-008-1
        @Test func withoutACameraThePanelOpensBelowTheEntryAndTakesTheKeyboard() async throws {
            let harness = Harness()
            defer { harness.stop() }
            #expect(!harness.panel.isVisible)

            harness.item.click(try click(.leftMouseUp))
            await wait { harness.panel.frame.width == 520 }

            let frame = harness.panel.frame
            #expect([frame.minX, frame.width, frame.maxY] == [492, 520, 740])
            #expect(harness.panel.isVisible)
            #expect(harness.panel.isKeyWindow)
            #expect(harness.presenter.island.isBelowMenuBar)
        }

        // Covers: SCN-UI-008-1
        @Test func withoutACameraNothingIsVisibleAfterClosing() async throws {
            let harness = Harness()
            defer { harness.stop() }
            harness.item.click(try click(.leftMouseUp))
            await wait { harness.panel.frame.width == 520 }

            harness.store.send(.escape)
            #expect(!harness.panel.isKeyWindow)
            await wait { !harness.panel.isVisible }

            #expect(!harness.panel.isVisible)
        }

        // Both events arrive before the presenter draws, so no motion ends and hides the panel.
        // Covers: SCN-UI-008-1
        @Test func anIslandThatOpensAndClosesInOneTurnLeavesNoPanel() async throws {
            let harness = Harness()
            defer { harness.stop() }
            harness.item.click(try click(.leftMouseUp))
            await wait { harness.panel.frame.width == 520 }
            harness.store.send(.escape)
            await wait { !harness.panel.isVisible }

            harness.item.click(try click(.leftMouseUp))
            harness.store.send(.escape)
            await wait { !harness.panel.isVisible }

            #expect(!harness.panel.isVisible)
        }

        // The end of the closing motion can arrive after the next click and before the next drawing.
        // Covers: SCN-UI-008-1
        @Test func aLateEndOfClosingDoesNotHideAnIslandThatOpensAgain() async throws {
            let harness = Harness()
            defer { harness.stop() }
            harness.item.click(try click(.leftMouseUp))
            harness.presenter.update()
            harness.store.send(.escape)
            harness.presenter.update()
            let endOfClosing = harness.presenter.island.onSettled

            harness.item.click(try click(.leftMouseUp))
            endOfClosing()

            #expect(harness.panel.isVisible)
            #expect(harness.store.state.presentation == .open(.home))
        }

        // Covers: REQ-HOME-004
        @Test func aShortMessageShowsBelowTheEntryWithoutTheKeyboardAndGoes() async throws {
            var state = IslandState()
            state.hud = Hud(
                symbol: .done, title: "Added to Shelf", detail: "Plan.pdf",
                until: FakeTime().now.addingTimeInterval(2.4))
            let harness = Harness(state)
            defer { harness.stop() }

            #expect(harness.panel.isVisible)
            #expect(!harness.panel.isKeyWindow)
            #expect(harness.panel.frame.width == 360)
            #expect(harness.panel.frame.height > 40)

            harness.store.send(.unlocked)  // The first event sets the deadline.
            harness.time.advance(by: .milliseconds(2400))
            await wait { !harness.panel.isVisible }

            #expect(!harness.panel.isVisible)
        }

        // Without a click nothing else shows the panel.
        // Covers: REQ-HOME-004
        @Test func aLaterMessageAlsoShowsThePanel() {
            var state = IslandState()
            state.hud = Hud(
                symbol: .done, title: "Added to Shelf", detail: "",
                until: FakeTime().now.addingTimeInterval(2.4))
            let harness = Harness(state)
            defer { harness.stop() }
            harness.panel.orderOut(nil)

            harness.store.send(.timer(.start(.focus, minutes: 25)))
            harness.presenter.update()

            #expect(harness.panel.isVisible)
            #expect(!harness.panel.isKeyWindow)
        }

        // Covers: REQ-UI-008
        @Test func anEntryWithoutAPlaceStillOpensThePanel() async throws {
            let harness = Harness()
            defer { harness.stop() }
            harness.anchor = nil

            harness.item.click(try click(.leftMouseUp))
            await wait { harness.panel.frame.width == 520 }

            #expect(display.contains(harness.panel.frame))
            #expect(harness.panel.isVisible)
        }

        // Covers: SCN-RES-001-2
        // Stopped: MenuBarItem
        @Test func aStoppedEntryNoLongerAnswers() throws {
            let harness = Harness()
            let menu = harness.item.menu()
            let updates = menu.indexOfItem(withTitle: "Check for Updates…")
            harness.stop()

            harness.item.click(try click(.leftMouseUp))
            menu.performActionForItem(at: menu.indexOfItem(withTitle: "Private mode"))
            try #require(updates >= 0)
            menu.performActionForItem(at: updates)

            #expect(harness.store.state == IslandState())
            #expect(harness.updateChecks == 0)
            #expect(harness.item.anchor == nil)
        }
    }
}
