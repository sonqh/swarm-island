// Implements: REQ-SHELF-004
import AppKit
import SwiftUI

/// The icon of a file. A drag takes the files out, and a click counts as a click on the row.
struct DragIcon: NSViewRepresentable {
    let image: NSImage?
    let urls: () -> [URL]
    let onClick: () -> Void

    func makeNSView(context: Context) -> DragIconView { DragIconView() }

    func updateNSView(_ view: DragIconView, context: Context) {
        view.image = image
        view.urls = urls
        view.onClick = onClick
    }
}

final class DragIconView: NSImageView, NSDraggingSource {
    /// Never a move, because the original must stay where it is.
    static let operations: NSDragOperation = [.copy, .link]
    private static let dragDistance: CGFloat = 3

    var urls: () -> [URL] = { [] }
    var onClick: () -> Void = {}
    private var pressed: NSEvent?

    init() {
        super.init(frame: .zero)
        imageScaling = .scaleProportionallyUpOrDown
        // The row has the name and the kind for VoiceOver.
        setAccessibilityElement(false)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { nil }

    override var intrinsicContentSize: NSSize {
        NSSize(width: NSView.noIntrinsicMetric, height: NSView.noIntrinsicMetric)
    }

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    override func mouseDown(with event: NSEvent) { pressed = event }

    override func mouseDragged(with event: NSEvent) {
        guard let pressed else { return }
        let start = pressed.locationInWindow
        let distance = hypot(event.locationInWindow.x - start.x, event.locationInWindow.y - start.y)
        guard distance >= Self.dragDistance else { return }
        self.pressed = nil
        let items = urls().map { url in
            let item = NSDraggingItem(pasteboardWriter: url as NSURL)
            item.setDraggingFrame(bounds, contents: image)
            return item
        }
        if !items.isEmpty { beginDraggingSession(with: items, event: pressed, source: self) }
    }

    override func mouseUp(with event: NSEvent) {
        if pressed != nil { onClick() }
        pressed = nil
    }

    func draggingSession(
        _ session: NSDraggingSession, sourceOperationMaskFor context: NSDraggingContext
    ) -> NSDragOperation { Self.operations }
}

/// Gives a SwiftUI button a view that a system picker can open at.
struct ViewAnchor: NSViewRepresentable {
    @MainActor final class Holder { weak var view: NSView? }

    let holder: Holder

    func makeNSView(context: Context) -> NSView {
        let view = NSView()
        holder.view = view
        return view
    }

    func updateNSView(_ view: NSView, context: Context) {}
}
