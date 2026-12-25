// Implements: REQ-UI-001
// Implements: REQ-UI-003
import AppKit
import Observation
import SwarmIslandCore
import SwarmIslandSystem
import SwiftUI

/// The island at the top center of a window that can be larger than it for a moment.
struct PanelContent: View {
    var island: IslandView

    var body: some View {
        island.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    }
}

/// Owns the frame of the panel and the view in it. It grows the window before the shape and shrinks it
/// after the shape.
@MainActor
final class PanelPresenter {
    var onSettings: () -> Void = {}
    var openURL: (URL) -> Void = { NSWorkspace.shared.open($0) }

    let dropTarget: DropTarget
    let shelfFiles: ShelfFiles
    private let store: IslandStore
    private let panel: IslandPanel
    private let displays: any DisplayReading
    private let anchor: () -> MenuBarItem.Anchor?
    private let pointer: () -> CGPoint
    private let reducesMotion: Bool?
    private let view: IslandHostingView<PanelContent>
    private var geometry: DisplayGeometry?
    private var placement = IslandSettings.Placement.automatic
    /// Counts the drawings. The end of a motion counts only when no later drawing exists.
    private var revision = 0
    /// The last drawing whose motion ended.
    private var settledRevision = 0
    private var isStopped = false

    var island: IslandView { view.rootView.island }
    /// The screen that has the island. Below the menu bar it can be another one than the screen of the camera.
    var screen: CGRect? {
        switch place {
        case .camera(_, let screen): screen
        case .menuBar(let anchor): anchor.screen
        case nil: nil
        }
    }

    /// `reducesMotion` replaces the setting of macOS in a test.
    init(
        store: IslandStore, panel: IslandPanel, displays: any DisplayReading,
        anchor: @escaping () -> MenuBarItem.Anchor? = { nil },
        pointer: @escaping () -> CGPoint = { NSEvent.mouseLocation }, reducesMotion: Bool? = nil,
        frontApp: FrontApp = FrontApp()
    ) {
        self.store = store
        dropTarget = DropTarget(store: store)
        shelfFiles = ShelfFiles(store: store, dropTarget: dropTarget, frontApp: frontApp)
        self.panel = panel
        self.displays = displays
        self.anchor = anchor
        self.pointer = pointer
        self.reducesMotion = reducesMotion
        view = IslandHostingView(
            rootView: PanelContent(island: IslandView(state: IslandState(), camera: .zero, screen: .zero)))
        view.dropTarget = dropTarget
        panel.host(view)
        panel.send = { [weak self] in self?.receive($0) }
        displaysChanged()
        observe()
        #if BENCH
            Bench.start(store: store, presenter: self)
        #endif
    }

    func stop() {
        isStopped = true
        dropTarget.stop()
        shelfFiles.stop()
        panel.send = { _ in }
        panel.hide()
        endHover()
    }

    func perform(_ effect: IslandEffect) {
        guard !isStopped else { return }
        switch effect {
        // Without a screen the panel must stay hidden, so it neither takes nor returns the keyboard.
        case .takeKeyboard:
            if place != nil { panel.takeKeyboard() }
        case .returnKeyboard:
            if place != nil { panel.returnKeyboard() }
        case .cancelPrompt:
            shelfFiles.cancelPrompt()
        case .announce(let text):
            AccessibilityNotification.Announcement(text).post()
        case .open(let url):
            openURL(url)
        case .saveSettings, .askForCalendar, .readCalendar:
            break  // The app delegate does these.
        }
    }

    /// Reads the screens again and places the panel once. Send `displayChanged` first, so that the island
    /// is closed.
    func displaysChanged() {
        guard !isStopped else { return }
        geometry = displays.geometry()
        placement = store.state.settings.placement
        guard let place, !hidesClosedIsland(at: place) else {
            draw()
            panel.hide()
            endHover()
            return
        }
        panel.setFrame(place.frame(for: size(of: islandView(at: place), at: place)), display: true)
        draw()
        panel.orderFrontRegardless()
        checkPointer()
    }

    /// Draws the present state, if it differs from the drawn one.
    func update() {
        guard !isStopped else { return }
        guard store.state.settings.placement == placement else { return displaysChanged() }
        guard store.state.visible != island.state.visible else {
            // The island opened and closed before this turn, so no motion will end and hide the panel.
            if settledRevision == revision { hideClosedIsland() }
            return
        }
        if let place {
            // Large enough for the old and the new shape, until the motion ends.
            let next = size(of: islandView(at: place), at: place)
            let union = CGSize(
                width: max(next.width, panel.frame.width), height: max(next.height, panel.frame.height))
            panel.setFrame(place.frame(for: union), display: true)
        }
        draw()
        // Below the menu bar a short message comes without a click, so nothing else shows the panel.
        if let place, !panel.isVisible, !hidesClosedIsland(at: place) { panel.orderFrontRegardless() }
    }

    /// A hidden panel gets no exit event, and a pending hover must not open Peek.
    private func endHover() {
        if store.state.pointerInside { store.send(.pointerExited) }
    }

    /// Where the panel hangs.
    private enum Place {
        case camera(CGRect, screen: CGRect)
        case menuBar(MenuBarItem.Anchor)

        var camera: CGSize {
            switch self {
            case .camera(let camera, _): camera.size
            case .menuBar: .zero
            }
        }

        var screen: CGSize {
            switch self {
            case .camera(_, let screen): screen.size
            case .menuBar(let anchor): anchor.screen.size
            }
        }

        func frame(for size: CGSize) -> CGRect {
            switch self {
            case .camera(let camera, let screen):
                Layout.panelFrame(size: size, camera: camera, screen: screen)
            case .menuBar(let anchor):
                Layout.menuBarPanelFrame(size: size, entry: anchor.entry, screen: anchor.screen)
            }
        }
    }

    /// Nil without any screen.
    private var place: Place? {
        guard let geometry else { return nil }
        if placement == .automatic, let camera = Layout.usableCamera(geometry) {
            return .camera(camera, screen: geometry.screen)
        }
        let menuBarHeight = geometry.camera?.height ?? Layout.menuBarHeight
        // macOS can hide the entry when the menu bar is full. Then use the middle of the menu bar.
        return .menuBar(
            anchor()
                ?? MenuBarItem.Anchor(
                    entry: CGRect(
                        x: geometry.screen.midX, y: geometry.screen.maxY - menuBarHeight, width: 0,
                        height: menuBarHeight),
                    screen: geometry.screen))
    }

    /// Below the menu bar nothing is visible while the island is closed.
    private func hidesClosedIsland(at place: Place) -> Bool {
        guard case .menuBar = place else { return false }
        return isClosed(store.state)
    }

    private func isClosed(_ state: IslandState) -> Bool {
        [.idle, .compact].contains(Layout.mode(for: state))
    }

    private func hideClosedIsland() {
        guard let place, hidesClosedIsland(at: place), panel.isVisible else { return }
        panel.hide()
        endHover()
    }

    private func draw() {
        revision += 1
        let drawing = revision
        var island = islandView(at: place)
        island.revision = drawing
        island.reducesMotion = reducesMotion
        island.send = { [weak self] in self?.store.send($0) }
        island.shelfActions = shelfFiles.actions
        island.onSettings = { [weak self] in self?.onSettings() }
        island.onSettled = { [weak self] in self?.settled(drawing) }
        view.rootView = PanelContent(island: island)
    }

    /// The shape has its new size, so the window can take it too.
    private func settled(_ drawing: Int) {
        guard !isStopped, drawing == revision, let place else { return }
        settledRevision = drawing
        // The state can be newer than the drawing, so take the size of what the shape shows.
        if case .menuBar = place, isClosed(island.state) {
            return hideClosedIsland()
        }
        let frame = place.frame(for: size(of: island, at: place))
        // A target that shrinks away from the drag would close and open again without an end.
        if store.state.isDropTarget, panel.frame.contains(frame) { return }
        guard frame != panel.frame else { return }
        panel.setFrame(frame, display: true)
        checkPointer()
    }

    /// AppKit can send no exit event when the window shrinks away from a resting pointer.
    private func checkPointer() {
        if store.state.pointerInside, !isPointerOnPanel { store.send(.pointerExited) }
    }

    /// AppKit sends an exit and an entry when the panel leaves the screen for a moment, also to a pointer
    /// that rests on it.
    private func receive(_ event: IslandEvent) {
        if event == .pointerExited, isPointerOnPanel { return }
        store.send(event)
    }

    /// Includes the top edge, because the pointer at the top of the screen is on it. The other far edges
    /// belong to the first point outside.
    private var isPointerOnPanel: Bool {
        let point = pointer()
        let frame = panel.frame
        return point.x >= frame.minX && point.x < frame.maxX && point.y > frame.minY && point.y <= frame.maxY
    }

    private func islandView(at place: Place?) -> IslandView {
        var island = IslandView(
            state: store.state, camera: place?.camera ?? .zero, screen: place?.screen ?? .zero)
        if case .menuBar = place { island.isBelowMenuBar = true }
        return island
    }

    /// The size of the window for what `island` shows.
    private func size(of island: IslandView, at place: Place) -> CGSize {
        let mode = Layout.mode(for: island.state)
        var contentHeight: CGFloat = 0
        if mode != .idle, mode != .compact {
            // A new view, so that the measurement holds none of the closures of the drawn one.
            let measured = IslandView(
                state: island.state, camera: place.camera, screen: place.screen,
                isBelowMenuBar: island.isBelowMenuBar)
            contentHeight = NSHostingView(rootView: measured).fittingSize.height
        }
        var size = Layout.size(
            for: mode, camera: place.camera, screen: place.screen, contentHeight: contentHeight,
            largerText: island.state.settings.largerText)
        if !island.isBelowMenuBar { size.width += 2 * Layout.concaveTopRadius(for: mode) }
        return size
    }

    private func observe() {
        withObservationTracking {
            _ = store.state
        } onChange: { [weak self] in
            // This runs before the change, so read the new state in a later turn.
            Task { @MainActor in
                guard let self, !self.isStopped else { return }
                self.observe()
                self.update()
            }
        }
    }
}
