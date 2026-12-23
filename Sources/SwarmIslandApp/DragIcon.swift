// Implements: REQ-SHELF-004
import AppKit
import SwiftUI

/// The icon of a file. A drag takes the files out, and a click counts as a click on the row.
struct DragIcon: NSViewRepresentable {
    let image: NSImage?
    let urls: () async -> [URL]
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

    var urls: () async -> [URL] = { [] }
    var onClick: () -> Void = {}
    private var pressed: NSEvent?
    /// The files of the pressed icon, as soon as the disk answers.
    private(set) var ready: [URL] = []
    private var reading: Task<Void, Never>?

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

    /// Reads the files now, so that the drag does not wait for the disk on the main thread.
    override func mouseDown(with event: NSEvent) {
        pressed = event
        reading = Task { [weak self, urls] in
            let urls = await urls()
            if !Task.isCancelled { self?.ready = urls }
        }
    }

    override func mouseDragged(with event: NSEvent) {
        guard let pressed else { return }
        let start = pressed.locationInWindow
        let distance = hypot(event.locationInWindow.x - start.x, event.locationInWindow.y - start.y)
        guard distance >= Self.dragDistance, !ready.isEmpty else { return }
        let items = ready.map { url in
            let item = NSDraggingItem(pasteboardWriter: url as NSURL)
            item.setDraggingFrame(bounds, contents: image)
            return item
        }
        release()
        beginDraggingSession(with: items, event: pressed, source: self)
    }

    override func mouseUp(with event: NSEvent) {
        if pressed != nil { onClick() }
        release()
    }

    private func release() {
        pressed = nil
        reading?.cancel()
        ready = []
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
