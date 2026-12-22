// Implements: REQ-SHELF-003
// Implements: REQ-SHELF-004
import AppKit
import SwarmIslandCore
import SwarmIslandSystem

/// Uses the files on Shelf. It looks at the selected files again just before each use, and nothing happens
/// when one of them is not available.
@MainActor
final class ShelfFiles: NSObject, @MainActor NSSharingServicePickerDelegate {
    /// A test replaces the parts that would touch the real Mac.
    var pasteboard = NSPasteboard.general
    var reveal: ([URL]) -> Void = { NSWorkspace.shared.activateFileViewerSelecting($0) }
    var chooseURLs: () async -> [URL] = ShelfFiles.openPanel

    private let store: IslandStore
    private let dropTarget: DropTarget
    private let references = FileReferences()
    private var picker: NSSharingServicePicker?

    init(store: IslandStore, dropTarget: DropTarget) {
        self.store = store
        self.dropTarget = dropTarget
    }

    var actions: ShelfActions {
        ShelfActions(
            refresh: { [weak self] in self?.refresh() }, choose: { [weak self] in self?.choose() },
            copy: { [weak self] in self?.copySelection() }, share: { [weak self] in self?.share(from: $0) },
            showInFinder: { [weak self] in self?.showInFinder() },
            urlsToDrag: { [weak self] in self?.urlsToDrag(from: $0) ?? [] },
            icon: { [weak self] in await self?.icon(of: $0) })
    }

    func refresh() {
        let items = store.state.shelf.items
        guard !items.isEmpty else { return }
        Task { [references, weak self] in
            let fresh = await Task.detached { references.refresh(items) }.value
            self?.store.send(.shelf(.refreshed(fresh)))
        }
    }

    func choose() {
        store.send(.promptOpened)
        Task { [weak self] in
            guard let urls = await self?.chooseURLs(), let self else { return }
            if !urls.isEmpty { dropTarget.add(urls) }
            store.send(.promptClosed(returnsKeyboard: true))
        }
    }

    func copySelection() {
        useSelection { [weak self] urls in
            guard let self else { return }
            pasteboard.clearContents()
            if pasteboard.writeObjects(urls.map { $0 as NSURL }) { store.send(.shelf(.copied)) }
        }
    }

    func showInFinder() {
        useSelection { [weak self] in self?.reveal($0) }
    }

    func share(from view: NSView) {
        useSelection { [weak self, weak view] urls in
            guard let self, let view, view.window != nil else { return }
            let picker = NSSharingServicePicker(items: urls)
            picker.delegate = self
            self.picker = picker
            store.send(.promptOpened)
            picker.show(relativeTo: view.bounds, of: view, preferredEdge: .minY)
        }
    }

    /// No service means that the user closed the picker. A service such as AirDrop has its own window.
    func sharingServicePicker(
        _ sharingServicePicker: NSSharingServicePicker, didChoose service: NSSharingService?
    ) {
        picker = nil
        store.send(.promptClosed(returnsKeyboard: service == nil))
    }

    /// AppKit needs the files at once when a drag begins, so this one reads them on the main thread.
    func urlsToDrag(from id: ShelfItem.ID) -> [URL] {
        let shelf = store.state.shelf
        let items = shelf.selection.contains(id) ? shelf.selected : shelf.items.filter { $0.id == id }
        let urls = items.compactMap(references.url)
        return urls.count == items.count ? urls : []
    }

    /// In Private mode only the general icon of the kind, because a file can have its own picture.
    func icon(of item: ShelfItem) async -> NSImage? {
        if store.state.settings.privateMode { return NSWorkspace.shared.icon(for: .data) }
        guard let url = await Task.detached(operation: { [references] in references.url(of: item) }).value
        else { return nil }
        return NSWorkspace.shared.icon(forFile: url.path)
    }

    private func useSelection(_ use: @escaping @MainActor ([URL]) -> Void) {
        let items = store.state.shelf.selected
        guard !items.isEmpty else { return }
        Task { [references, weak self] in
            let (fresh, urls) = await Task.detached {
                (references.refresh(items), items.compactMap(references.url))
            }.value
            self?.store.send(.shelf(.refreshed(fresh)))
            if urls.count == items.count { use(urls) }
        }
    }

    /// It takes the keyboard without making this app active, so the previous app gets it back later.
    private static func openPanel() async -> [URL] {
        let panel = NSOpenPanel()
        panel.styleMask.insert(.nonactivatingPanel)
        panel.level = .modalPanel
        panel.allowsMultipleSelection = true
        panel.canChooseDirectories = true
        panel.prompt = "Add to Shelf"
        return await panel.begin() == .OK ? panel.urls : []
    }
}

/// What the Shelf screen can ask for.
struct ShelfActions {
    var refresh: () -> Void = {}
    var choose: () -> Void = {}
    var copy: () -> Void = {}
    /// The picker opens at this view.
    var share: (NSView) -> Void = { _ in }
    var showInFinder: () -> Void = {}
    var urlsToDrag: (ShelfItem.ID) -> [URL] = { _ in [] }
    var icon: (ShelfItem) async -> NSImage? = { _ in nil }
}
