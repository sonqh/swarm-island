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

/// Connects the store with macOS. A test replaces the parts that would touch the real Mac.
@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    private let settingsStore: SettingsStore
    private let displays: any DisplayReading
    private let hotKeys: any HotKeyRegistering
    private let loginItem: any LoginItemService
    private let notifications: NotificationCenter

    private(set) lazy var store: IslandStore = {
        var state = IslandState()
        state.settings = settingsStore.load()
        return IslandStore(state: state, time: SystemTime(), scheduler: SystemScheduler()) { [weak self] in
            self?.perform($0)
        }
    }()
    let panel = IslandPanel()
    private lazy var presenter: PanelPresenter = PanelPresenter(
        store: store, panel: panel, displays: displays,
        anchor: { [weak self] in self?.menuBarItem.anchor })
    private lazy var menuBarItem = MenuBarItem(
        store: store, onSettings: { [weak self] in self?.settingsWindow.show() },
        quit: { NSApplication.shared.terminate(nil) })
    private lazy var shortcut = Shortcut(registrar: hotKeys) { [weak self] in
        self?.store.send(.shortcut)
    }
    private(set) lazy var settingsWindow = SettingsWindow(
        store: store, loginItem: loginItem, refusedShortcut: { nil })
    private lazy var systemEvents = SystemEvents(local: notifications) { [weak self] event in
        guard let self else { return }
        store.send(event)
        // The state of a closed island does not change, so the presenter would not notice.
        if event == .displayChanged { presenter.displaysChanged() }
    }

    init(
        settingsStore: SettingsStore = SettingsStore(), displays: any DisplayReading = Displays(),
        hotKeys: any HotKeyRegistering = CarbonHotKeys(),
        loginItem: any LoginItemService = MainAppLoginItem(), notifications: NotificationCenter = .default
    ) {
        self.settingsStore = settingsStore
        self.displays = displays
        self.hotKeys = hotKeys
        self.loginItem = loginItem
        self.notifications = notifications
    }

    func applicationDidFinishLaunching(_ notification: Notification) { start() }

    func applicationWillTerminate(_ notification: Notification) { stop() }

    func start() {
        _ = menuBarItem
        _ = presenter
        _ = systemEvents
        shortcut.use(store.state.settings.shortcut)
    }

    func stop() {
        systemEvents.stop()
        shortcut.stop()
        presenter.stop()
        menuBarItem.stop()
        settingsWindow.stop()
    }

    private func perform(_ effect: IslandEffect) {
        presenter.perform(effect)
    }
}
