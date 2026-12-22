// Implements: REQ-UI-001
import AppKit
import SwarmIslandCore
import SwarmIslandSystem

@main
enum AppMain {
    @MainActor
    static func main() {
        let app = NSApplication.shared
        app.setActivationPolicy(.accessory)
        let delegate = AppDelegate()
        app.delegate = delegate
        // `NSApplication` holds its delegate weakly.
        withExtendedLifetime(delegate) { app.run() }
    }
}

/// Connects the store, the panel and the screens.
@MainActor
private final class AppDelegate: NSObject, NSApplicationDelegate {
    private lazy var store: IslandStore = IslandStore(
        state: IslandState(), time: SystemTime(), scheduler: SystemScheduler()
    ) { [weak self] in
        self?.presenter.perform($0)
    }
    private lazy var presenter: PanelPresenter = PanelPresenter(
        store: store, panel: IslandPanel(), displays: Displays(),
        anchor: { [weak self] in self?.menuBarItem.anchor })
    private lazy var menuBarItem = MenuBarItem(
        store: store, onSettings: { [weak self] in self?.presenter.onSettings() },
        quit: { NSApplication.shared.terminate(nil) })
    private lazy var shortcut = Shortcut(registrar: CarbonHotKeys()) { [weak self] in
        self?.store.send(.shortcut)
    }

    private lazy var systemEvents = SystemEvents { [weak self] event in
        guard let self else { return }
        store.send(event)
        // The state of a closed island does not change, so the presenter would not notice.
        if event == .displayChanged { presenter.displaysChanged() }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        _ = menuBarItem
        _ = presenter
        _ = systemEvents
        shortcut.use(store.state.settings.shortcut)
    }

    func applicationWillTerminate(_ notification: Notification) {
        systemEvents.stop()
        shortcut.stop()
        presenter.stop()
        menuBarItem.stop()
    }
}
