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
    /// Task 3.2 opens the settings window here.
    var onSettings: () -> Void = {}

    private let store: IslandStore
    private let panel: IslandPanel
    private let displays: any DisplayReading
    private let pointer: () -> CGPoint
    private let reducesMotion: Bool?
    private let view: IslandHostingView<PanelContent>
    private var geometry: DisplayGeometry?
    /// Counts the drawings. The end of a motion counts only when no later drawing exists.
    private var revision = 0
    private var isStopped = false

    var island: IslandView { view.rootView.island }

    /// `reducesMotion` replaces the setting of macOS in a test.
    init(
        store: IslandStore, panel: IslandPanel, displays: any DisplayReading,
        anchor: @escaping () -> MenuBarItem.Anchor? = { nil },
        pointer: @escaping () -> CGPoint = { NSEvent.mouseLocation }, reducesMotion: Bool? = nil
    ) {
        self.store = store
        self.panel = panel
        self.displays = displays
        self.pointer = pointer
        self.reducesMotion = reducesMotion
        view = IslandHostingView(
            rootView: PanelContent(island: IslandView(presentation: .closed, camera: .zero, screen: .zero)))
        panel.host(view)
        panel.send = { [weak store] in store?.send($0) }
        displaysChanged()
        observe()
    }

    func stop() {
        isStopped = true
        panel.send = { _ in }
        panel.hide()
        endHover()
    }

    func perform(_ effect: IslandEffect) {
        guard !isStopped else { return }
        switch effect {
        // A hidden panel must stay hidden, so it neither takes nor returns the keyboard.
        case .takeKeyboard:
            if camera != nil { panel.takeKeyboard() }
        case .returnKeyboard:
            if camera != nil { panel.returnKeyboard() }
        case .saveSettings, .announce:
            break
        }
    }

    /// Reads the screens again and places the panel once.
    func displaysChanged() {
        guard !isStopped else { return }
        geometry = displays.geometry()
        guard let geometry, let camera else {
            draw()
            panel.hide()
            endHover()
            return
        }
        let wanted = size(
            of: islandView(camera: camera.size, screen: geometry.screen.size), on: geometry, camera: camera)
        panel.setFrame(
            Layout.panelFrame(size: wanted, camera: camera, screen: geometry.screen), display: true)
        draw()
        panel.orderFrontRegardless()
        checkPointer()
    }

    /// Draws the present state, if it differs from the drawn one.
    func update() {
        guard !isStopped else { return }
        let presentation = store.state.presentation
        guard
            presentation != island.presentation || store.state.settings.largerText != island.largerText
        else { return }
        if let geometry, let camera {
            // Large enough for the old and the new shape, until the motion ends.
            let next = size(
                of: islandView(camera: camera.size, screen: geometry.screen.size), on: geometry,
                camera: camera)
            let union = CGSize(
                width: max(next.width, panel.frame.width), height: max(next.height, panel.frame.height))
            panel.setFrame(
                Layout.panelFrame(size: union, camera: camera, screen: geometry.screen), display: true)
        }
        draw()
    }

    /// A hidden panel gets no exit event, and a pending hover must not open Peek.
    private func endHover() {
        if store.state.pointerInside { store.send(.pointerExited) }
    }

    private var camera: CGRect? {
        geometry.flatMap(Layout.usableCamera)
    }

    private func draw() {
        revision += 1
        let drawing = revision
        var island = islandView(camera: camera?.size ?? .zero, screen: geometry?.screen.size ?? .zero)
        island.revision = drawing
        island.reducesMotion = reducesMotion
        island.onClick = { [weak self] in self?.store.send(.clicked) }
        island.onSettings = { [weak self] in self?.onSettings() }
        island.onSettled = { [weak self] in self?.settled(drawing) }
        view.rootView = PanelContent(island: island)
    }

    /// The shape has its new size, so the window can take it too.
    private func settled(_ drawing: Int) {
        guard !isStopped, drawing == revision, let geometry, let camera else { return }
        // The state can be newer than the drawing, so take the size of what the shape shows.
        let frame = Layout.panelFrame(
            size: size(of: island, on: geometry, camera: camera), camera: camera, screen: geometry.screen)
        guard frame != panel.frame else { return }
        panel.setFrame(frame, display: true)
        checkPointer()
    }

    /// AppKit can send no exit event when the window shrinks away from a resting pointer.
    private func checkPointer() {
        let point = pointer()
        let frame = panel.frame
        // Includes the edges, because the pointer at the top of the screen is on the top edge.
        let isInside =
            point.x >= frame.minX && point.x <= frame.maxX && point.y >= frame.minY && point.y <= frame.maxY
        if store.state.pointerInside, !isInside {
            store.send(.pointerExited)
        }
    }

    private func islandView(camera: CGSize, screen: CGSize) -> IslandView {
        IslandView(
            presentation: store.state.presentation, camera: camera, screen: screen,
            largerText: store.state.settings.largerText)
    }

    /// The size of the window for what `island` shows.
    private func size(of island: IslandView, on geometry: DisplayGeometry, camera: CGRect) -> CGSize {
        let mode = Layout.mode(for: island.presentation)
        var contentHeight: CGFloat = 0
        if mode == .peek || mode == .open {
            // A new view, so that the measurement holds none of the closures of the drawn one.
            let measured = IslandView(
                presentation: island.presentation, camera: camera.size, screen: geometry.screen.size,
                largerText: island.largerText)
            contentHeight = NSHostingView(rootView: measured).fittingSize.height
        }
        return Layout.size(
            for: mode, camera: camera.size, screen: geometry.screen.size, contentHeight: contentHeight,
            largerText: island.largerText)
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
