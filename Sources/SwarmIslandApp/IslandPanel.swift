// Implements: REQ-UI-001
// Implements: REQ-UI-006
import AppKit
import SwarmIslandCore
import SwiftUI

/// The one window of the island. It takes the keyboard only between `takeKeyboard` and `returnKeyboard`.
final class IslandPanel: NSPanel, NSWindowDelegate {
    private(set) var allowsKeyboard = false
    /// Receives each event of the pointer, the keys and the focus.
    var send: @MainActor (IslandEvent) -> Void = { _ in }
    private let pointer = PointerTracker()

    convenience init() {
        self.init(
            contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered,
            defer: false)
        isFloatingPanel = true
        hidesOnDeactivate = false
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        isMovable = false
        isReleasedWhenClosed = false
        // `returnKeyboard` hides and shows the panel, and macOS would zoom it both times.
        animationBehavior = .none
        // After `isFloatingPanel`, because that one sets a level too.
        level = NSWindow.Level(rawValue: NSWindow.Level.mainMenu.rawValue + 1)
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenAuxiliary]
        delegate = self
        pointer.send = { [weak self] in self?.send($0) }
    }

    func host<Content: View>(_ view: IslandHostingView<Content>) {
        // The presenter alone sets the size. The view must not resize the window or avoid the camera.
        view.sizingOptions = []
        view.safeAreaRegions = []
        view.addTrackingArea(
            NSTrackingArea(
                rect: .zero, options: [.activeAlways, .mouseEnteredAndExited, .inVisibleRect],
                owner: pointer, userInfo: nil))
        contentView = view
    }

    override var canBecomeKey: Bool { allowsKeyboard }

    func takeKeyboard() {
        allowsKeyboard = true
        makeKeyAndOrderFront(nil)
        makeFirstResponder(contentView)
    }

    /// The previous app gets the keyboard back, because it stayed active.
    func returnKeyboard() {
        allowsKeyboard = false
        CATransaction.begin()
        orderOut(nil)
        orderFrontRegardless()
        CATransaction.commit()
    }

    func hide() {
        allowsKeyboard = false
        orderOut(nil)
    }

    func windowDidResignKey(_ notification: Notification) {
        send(.lostKeyboard)
    }

    /// AppKit would move the window below the menu bar.
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect {
        frameRect
    }

    override func sendEvent(_ event: NSEvent) {
        if let islandEvent = keyEvent(event) {
            send(islandEvent)
        } else {
            super.sendEvent(event)
        }
    }

    /// The app has no menu, so AppKit offers ⌘[ here before `sendEvent`.
    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        if let islandEvent = keyEvent(event) {
            send(islandEvent)
            return true
        }
        return super.performKeyEquivalent(with: event)
    }

    private func keyEvent(_ event: NSEvent) -> IslandEvent? {
        guard event.type == .keyDown else { return nil }
        let escapeKeyCode: UInt16 = 53
        if event.keyCode == escapeKeyCode { return .escape }
        let modifiers = event.modifierFlags.intersection([.command, .option, .control, .shift])
        if modifiers == .command, event.charactersIgnoringModifiers == "[" { return .back }
        return nil
    }
}

/// The app is not active when the user clicks the closed island, so AppKit would swallow the first click.
final class IslandHostingView<Content: View>: NSHostingView<Content> {
    var dropTarget: DropTarget? {
        didSet { registerForDraggedTypes(DropTarget.types) }
    }
    private var dragOperation: NSDragOperation = []

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    override func draggingEntered(_ sender: any NSDraggingInfo) -> NSDragOperation {
        // Only a drag of this app has a source here.
        dragOperation =
            dropTarget?.enter(
                sender.draggingPasteboard, allowed: sender.draggingSourceOperationMask,
                isOwnDrag: sender.draggingSource != nil) ?? []
        return dragOperation
    }

    override func draggingUpdated(_ sender: any NSDraggingInfo) -> NSDragOperation { dragOperation }

    override func draggingExited(_ sender: (any NSDraggingInfo)?) { dropTarget?.exit() }

    override func draggingEnded(_ sender: any NSDraggingInfo) { dropTarget?.exit() }

    override func prepareForDragOperation(_ sender: any NSDraggingInfo) -> Bool { dragOperation != [] }

    override func performDragOperation(_ sender: any NSDraggingInfo) -> Bool {
        dropTarget?.drop(sender.draggingPasteboard) ?? false
    }
}

/// Owns the tracking area, so that the hover areas of SwiftUI do not reach these methods.
private final class PointerTracker: NSResponder {
    var send: @MainActor (IslandEvent) -> Void = { _ in }

    override func mouseEntered(with event: NSEvent) {
        send(.pointerEntered)
    }

    override func mouseExited(with event: NSEvent) {
        send(.pointerExited)
    }
}
