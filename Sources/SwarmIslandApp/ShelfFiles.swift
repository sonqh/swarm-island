// Implements: REQ-SHELF-003
// Implements: REQ-SHELF-004
import AppKit
import SwarmIslandCore
import SwarmIslandSystem

/// Uses the files on Shelf. It looks at the selected files again just before each use, and nothing happens
/// when one of them is not available.
@MainActor
final class ShelfFiles: NSObject, @MainActor NSSharingServicePickerDelegate,
    @MainActor NSSharingServiceDelegate
{
    typealias Look = @Sendable ([ShelfItem]) async -> (items: [ShelfItem], urls: [URL])

    /// A test replaces the parts that would touch the real Mac.
    var pasteboard = NSPasteboard.general
    var reveal: ([URL]) -> Void = { NSWorkspace.shared.activateFileViewerSelecting($0) }
    var fileIcon: (URL) -> NSImage = { NSWorkspace.shared.icon(forFile: $0.path) }
    var chooseURLs: (() async -> [URL])?
    /// Reads the disk away from the main thread. The answer can come late or never.
    var look: Look = { items in
        await Task.detached {
            let references = FileReferences()
            return (references.refresh(items), items.compactMap(references.url))
        }.value
    }

    private let store: IslandStore
    private let dropTarget: DropTarget
    private var openPanel: NSOpenPanel?
    private var picker: NSSharingServicePicker?
    private let frontApp: FrontApp
    /// The front app when the picker opened.
    private var pickerApp: NSRunningApplication?
    /// True from the choice of a service to its end. AirDrop shows a window of this app in that time.
    var isSharing: Bool { service != nil }
    private var service: NSSharingService?
    /// Counts the openings of the Shelf screen. A late answer belongs to its own visit only.
    private var visit = 0
    private var isStopped = false

    init(store: IslandStore, dropTarget: DropTarget, frontApp: FrontApp) {
        self.frontApp = frontApp
        self.store = store
        self.dropTarget = dropTarget
    }

    var actions: ShelfActions {
        ShelfActions(
            open: { [weak self] in self?.shelfOpened() }, choose: { [weak self] in self?.choose() },
            copy: { [weak self] in self?.copySelection() }, share: { [weak self] in self?.share(from: $0) },
            showInFinder: { [weak self] in self?.showInFinder() },
            urlsToDrag: { [weak self] in await self?.urlsToDrag(from: $0) ?? [] },
            icon: { [weak self] in await self?.icon(of: $0) })
    }

    func stop() {
        isStopped = true
        cancelPrompt()
    }

    func shelfOpened() {
        visit += 1
        let items = store.state.shelf.items
        guard !items.isEmpty else { return }
        Task { _ = await read(items) }
    }

    func choose() {
        guard !isStopped, !store.state.awaitingSystemPrompt else { return }
        store.send(.promptOpened)
        frontApp.remember()
        // Settings can be the window that the user works in.
        let wasActive = frontApp.isActive()
        Task { [weak self] in
            guard let self else { return }
            let urls = if let chooseURLs { await chooseURLs() } else { await chooseInPanel() }
            guard !isStopped else { return }
            // The panel can still have made this app active.
            if !wasActive { frontApp.giveBack() }
            if !urls.isEmpty { dropTarget.add(urls) }
            store.send(.promptClosed(returnsKeyboard: true))
        }
    }

    func copySelection() {
        useSelection { [self] urls in
            pasteboard.clearContents()
            if pasteboard.writeObjects(urls.map { $0 as NSURL }) { store.send(.shelf(.copied)) }
        }
    }

    func showInFinder() {
        useSelection { [self] in reveal($0) }
    }

    func share(from view: NSView) {
        useSelection { [self, weak view] urls in
            guard let view, view.window != nil, !store.state.awaitingSystemPrompt else { return }
            let picker = NSSharingServicePicker(items: itemsToShare(urls))
            picker.delegate = self
            self.picker = picker
            pickerApp = frontApp.current()
            store.send(.promptOpened)
            picker.show(relativeTo: view.bounds, of: view, preferredEdge: .minY)
        }
    }

    /// No service means that the user closed the picker, perhaps with a change to another app. That app keeps
    /// the keyboard. A service such as AirDrop has its own window.
    func sharingServicePicker(
        _ sharingServicePicker: NSSharingServicePicker, didChoose service: NSSharingService?
    ) {
        picker = nil
        // A second picker without a choice does not end the first service.
        if let service { self.service = service }
        let isSameApp = frontApp.current() == pickerApp
        store.send(.promptClosed(returnsKeyboard: service == nil && isSameApp))
    }

    func sharingServicePicker(
        _ sharingServicePicker: NSSharingServicePicker, delegateFor sharingService: NSSharingService
    ) -> (any NSSharingServiceDelegate)? {
        self
    }

    func sharingService(_ sharingService: NSSharingService, didShareItems items: [Any]) {
        sharingEnded(sharingService)
    }

    /// Also when the user cancels.
    func sharingService(
        _ sharingService: NSSharingService, didFailToShareItems items: [Any], error: any Error
    ) {
        sharingEnded(sharingService)
    }

    private func sharingEnded(_ ended: NSSharingService) {
        guard ended === service else { return }
        service = nil
        frontApp.returnUnlessNeeded()
    }

    /// The picker shows a title and an icon above the services. In Private mode they are the general ones. The
    /// file that a service gets is the same.
    func itemsToShare(_ urls: [URL]) -> [Any] {
        guard store.state.settings.privateMode else { return urls }
        let titles = store.state.shelf.selected.map { PrivateText.name(of: $0, isPrivate: true) }
        let icon = NSWorkspace.shared.icon(for: .data)
        return zip(urls, titles).map { url, title in
            NSPreviewRepresentingActivityItem(item: url as NSURL, title: title, image: nil, icon: icon)
        }
    }

    func cancelPrompt() {
        openPanel?.cancel(nil)
        picker?.close()
        picker = nil
    }

    /// If its row is selected, all selected files join the drag.
    func urlsToDrag(from id: ShelfItem.ID) async -> [URL] {
        let shelf = store.state.shelf
        return await read(shelf.selection.contains(id) ? shelf.selected : shelf.items.filter { $0.id == id })
    }

    /// In Private mode only the general icon of the kind, because a file can have its own picture.
    func icon(of item: ShelfItem) async -> NSImage? {
        let url = store.state.settings.privateMode ? nil : await look([item]).urls.first
        if store.state.settings.privateMode { return NSWorkspace.shared.icon(for: .data) }
        return url.map(fileIcon)
    }

    private func useSelection(_ use: @escaping @MainActor ([URL]) -> Void) {
        let (visit, selected) = (visit, store.state.shelf.selected)
        guard !isStopped, !selected.isEmpty else { return }
        Task { [weak self] in
            guard let urls = await self?.read(selected), let self, !isStopped, !urls.isEmpty else { return }
            // The user can have closed the island or changed the selection during a slow answer.
            guard visit == self.visit, store.state.presentation == .open(.shelf),
                store.state.shelf.selected.map(\.id) == selected.map(\.id)
            else { return }
            use(urls)
        }
    }

    /// Updates the rows. Empty when one of the files is not available.
    private func read(_ items: [ShelfItem]) async -> [URL] {
        let (fresh, urls) = await look(items)
        guard !isStopped else { return [] }
        store.send(.shelf(.refreshed(fresh)))
        return urls.count == items.count ? urls : []
    }

    private func chooseInPanel() async -> [URL] {
        let panel = NSOpenPanel()
        // It takes the keyboard without making this app active, as the island does.
        panel.styleMask.insert(.nonactivatingPanel)
        panel.level = .modalPanel
        panel.allowsMultipleSelection = true
        panel.canChooseDirectories = true
        panel.prompt = "Add to Shelf"
        openPanel = panel
        defer { openPanel = nil }
        return await panel.begin() == .OK ? panel.urls : []
    }
}

/// What the Shelf screen can ask for.
struct ShelfActions {
    var open: () -> Void = {}
    var choose: () -> Void = {}
    var copy: () -> Void = {}
    /// The picker opens at this view.
    var share: (NSView) -> Void = { _ in }
    var showInFinder: () -> Void = {}
    var urlsToDrag: (ShelfItem.ID) async -> [URL] = { _ in [] }
    var icon: (ShelfItem) async -> NSImage? = { _ in nil }
}
