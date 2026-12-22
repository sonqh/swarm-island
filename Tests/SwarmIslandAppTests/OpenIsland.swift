import AppKit
import SwarmIslandCore
import SwarmIslandSystem
import SwarmIslandTestSupport
import Testing

@testable import SwarmIslandApp

@MainActor
final class FixedDisplay: DisplayReading {
    func geometry() -> DisplayGeometry? {
        DisplayGeometry(
            screen: CGRect(x: 0, y: 0, width: 1024, height: 768),
            camera: CGRect(x: 412, y: 736, width: 200, height: 32))
    }
}

/// Opens one screen in the real panel and presses keys there.
@MainActor
final class OpenIsland {
    let time = FakeTime()
    let panel = IslandPanel()
    private var state = IslandState()
    private(set) lazy var store: IslandStore = IslandStore(state: state, time: time, scheduler: time) {
        [unowned self] in presenter.perform($0)
    }
    private(set) lazy var presenter: PanelPresenter = PanelPresenter(
        store: store, panel: panel, displays: FixedDisplay(), reducesMotion: true)

    init(calendar: CalendarAccess = .granted) {
        state.calendarAccess = calendar
        _ = NSApplication.shared  // CI has no running app.
        NSApp.setActivationPolicy(.accessory)
        turnOnAccessibility()
        _ = presenter
        store.send(.clicked)
    }

    func show(_ screen: Screen) async {
        store.send(.show(screen))
        presenter.update()
        await wait(until: { false }, turns: 30)
    }

    /// Everything that a person can read on the island.
    var texts: [String] {
        elements.map(\.text)
    }

    private var elements: [AccessibleElement] { panel.contentView.map { accessibleElements(in: $0) } ?? [] }

    func isEnabled(_ text: String) -> Bool? {
        elements.first { $0.text == text }?.isEnabled
    }

    func press(_ characters: String, code: UInt16 = 0) throws {
        panel.sendEvent(
            try #require(
                NSEvent.keyEvent(
                    with: .keyDown, location: .zero, modifierFlags: [], timestamp: 0,
                    windowNumber: panel.windowNumber, context: nil, characters: characters,
                    charactersIgnoringModifiers: characters, isARepeat: false, keyCode: code)))
    }
}
