// Implements: REQ-UI-001
// Implements: REQ-MEET-001
// Implements: REQ-REL-002
import AppKit
import Carbon.HIToolbox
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
    private let calendar: CalendarReader
    private let frontApp: @MainActor () -> pid_t?
    private let notifications: NotificationCenter
    private let checkRelease: @Sendable () async -> UpdateResult
    private let showAlert: @MainActor (NSAlert, _ takesKeyboard: Bool) -> NSApplication.ModalResponse
    private let openPage: @MainActor (URL) -> Bool
    /// Lives from the click until the alert is closed. Decision 010/D2.
    private var updateCheck: Task<Void, Never>?
    private var isShowingUpdate = false
    /// The question of macOS is open and the island still waits for it.
    private var isAskingForCalendar = false

    private(set) lazy var store: IslandStore = {
        var state = IslandState()
        state.settings = settingsStore.load()
        return IslandStore(state: state, time: SystemTime(), scheduler: SystemScheduler()) { [weak self] in
            self?.perform($0)
        }
    }()
    let panel = IslandPanel()
    let activation = FrontApp()
    private(set) lazy var presenter: PanelPresenter = PanelPresenter(
        store: store, panel: panel, displays: displays,
        anchor: { [weak self] in self?.menuBarItem.anchor }, frontApp: activation)
    private(set) lazy var menuBarItem: MenuBarItem = MenuBarItem(
        store: store, onSettings: { [weak self] in self?.openSettings(on: self?.menuBarItem.anchor?.screen) },
        onCheckForUpdates: { [weak self] in self?.checkForUpdates() },
        quit: { NSApplication.shared.terminate(nil) })
    private lazy var shortcut = Shortcut(registrar: hotKeys) { [weak self] in
        self?.store.send(.shortcut)
    }
    private(set) lazy var settingsWindow = SettingsWindow(
        store: store, loginItem: loginItem,
        conflict: { [weak self] in
            guard let shortcut = self?.shortcut, let choice = shortcut.choice,
                case .unavailable(let status) = shortcut.registration
            else { return nil }
            return ShortcutConflict(
                choice: choice, isUsedByAnotherApp: status == OSStatus(eventHotKeyExistsErr))
        })
    private var isStopped = false
    private lazy var systemEvents = SystemEvents(local: notifications) { [weak self] event in
        guard let self else { return }
        store.send(event)
        // The state of a closed island does not change, so the presenter would not notice.
        if event == .displayChanged { presenter.displaysChanged() }
    }

    init(
        settingsStore: SettingsStore = SettingsStore(), displays: any DisplayReading = Displays(),
        hotKeys: any HotKeyRegistering = CarbonHotKeys(),
        loginItem: any LoginItemService = MainAppLoginItem(), calendar: CalendarReader = CalendarReader(),
        frontApp: @escaping @MainActor () -> pid_t? = {
            NSWorkspace.shared.frontmostApplication?.processIdentifier
        },
        notifications: NotificationCenter = .default,
        checkForUpdates: @escaping @Sendable () async -> UpdateResult = { await UpdateCheck().run() },
        showAlert: @escaping @MainActor (NSAlert, _ takesKeyboard: Bool) -> NSApplication.ModalResponse = {
            UpdateAlert.run($0, takesKeyboard: $1)
        },
        openPage: @escaping @MainActor (URL) -> Bool = { NSWorkspace.shared.open($0) }
    ) {
        self.settingsStore = settingsStore
        self.displays = displays
        self.hotKeys = hotKeys
        self.loginItem = loginItem
        self.calendar = calendar
        self.frontApp = frontApp
        self.notifications = notifications
        checkRelease = checkForUpdates
        self.showAlert = showAlert
        self.openPage = openPage
    }

    func applicationDidFinishLaunching(_ notification: Notification) { start() }

    func applicationWillTerminate(_ notification: Notification) { stop() }

    func start() {
        _ = menuBarItem
        presenter.onSettings = { [weak self] in self?.openSettings(on: self?.presenter.screen) }
        _ = systemEvents
        activation.keepsActivation = { [weak self] in
            guard let self, !store.state.isDropTarget else { return false }
            return settingsWindow.window.isVisible || store.state.awaitingSystemPrompt
                || presenter.shelfFiles.isSharing || isShowingUpdate
        }
        activation.watch(local: notifications)
        shortcut.use(store.state.settings.shortcut)
        store.send(.meetings(.changed))
    }

    func stop() {
        isStopped = true
        updateCheck?.cancel()
        systemEvents.stop()
        activation.stop()
        shortcut.stop()
        presenter.stop()
        menuBarItem.stop()
        settingsWindow.stop()
    }

    private func perform(_ effect: IslandEffect) {
        guard !isStopped else { return }
        switch effect {
        case .saveSettings(let settings):
            settingsStore.save(settings)
            if settings.shortcut != shortcut.choice { shortcut.use(settings.shortcut) }
        case .askForCalendar:
            askForCalendar()
        case .readCalendar:
            readCalendar()
        case .cancelPrompt:
            // macOS keeps its question open, but the island no longer waits for the answer.
            isAskingForCalendar = false
            activation.forgetQuestion()
        default:
            break
        }
        presenter.perform(effect)
    }

    private func readCalendar() {
        Task {
            let reading = await calendar.read(now: SystemTime().now)
            if !isStopped { store.send(.meetings(.read(reading.access, reading.meetings))) }
        }
    }

    private func askForCalendar() {
        isAskingForCalendar = true
        let app = frontApp()
        Task {
            await calendar.requestAccess()
            guard !isStopped else { return }
            if isAskingForCalendar {
                activation.whenQuestionIsGone(front: frontApp()) { [weak self] front in
                    guard let self else { return }
                    isAskingForCalendar = false
                    // The user can type in another app while the question is open.
                    store.send(.promptClosed(returnsKeyboard: front == app))
                }
            }
            store.send(.meetings(.changed))
        }
    }

    /// Only the menu item calls this. Decision 010/D3.
    private func checkForUpdates() {
        guard !isStopped, updateCheck == nil else { return }
        let app = frontApp()
        updateCheck = Task {
            let result = await checkRelease()
            // A modal alert holds its caller. Inside this task it would also hold each other task of the main
            // actor, so the alert starts from the run loop.
            RunLoop.main.perform { [weak self] in
                MainActor.assumeIsolated { self?.show(result, clickedIn: app) }
            }
            // `perform` does not wake a loop that waits for an event.
            CFRunLoopWakeUp(CFRunLoopGetMain())
        }
    }

    private func show(_ result: UpdateResult, clickedIn app: pid_t?) {
        guard !isStopped else { return }
        activation.remember()
        // Settings can be the window that the user works in.
        let wasActive = activation.isActive()
        // The answer can take 10 seconds. A user who types in another app by then keeps the keyboard there.
        let front = frontApp()
        let takesKeyboard = front == app || front == ProcessInfo.processInfo.processIdentifier
        isShowingUpdate = true
        let answer = showAlert(UpdateAlert.alert(for: result), takesKeyboard)
        isShowingUpdate = false
        updateCheck = nil
        // The app can have stopped while the alert was open.
        guard !isStopped else { return }
        // The browser comes to the front by itself.
        if let page = UpdateAlert.page(of: result, answer: answer), openPage(page) { return }
        // Without a window this app must not keep the keyboard. A click on an alert that did not take it also
        // makes the app active.
        if !wasActive { activation.giveBack() }
    }

    private func openSettings(on screen: CGRect?) {
        guard !isStopped else { return }
        // The other app can have released the keys since the last attempt.
        if case .unavailable = shortcut.registration, let choice = shortcut.choice { shortcut.use(choice) }
        // First give the keyboard back, so that the closing island cannot take it from the window.
        store.send(.escape)
        settingsWindow.show(on: screen)
    }
}
