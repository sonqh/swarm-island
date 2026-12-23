// Implements: REQ-SHELF-002
// Implements: REQ-SHELF-001
import AppKit
import SwarmIslandCore
import SwarmIslandSystem

/// Decides what a drag over the island can do. The view of the panel passes the calls of AppKit on.
@MainActor
final class DropTarget {
    /// No text and no web link. A promise opens the target only to say why it is refused.
    static let types: [NSPasteboard.PasteboardType] = [.fileURL] + promiseTypes
    private static let promiseTypes = NSFilePromiseReceiver.readableDraggedTypes.map {
        NSPasteboard.PasteboardType($0)
    }

    let frontApp = FrontApp()
    private let store: IslandStore
    private let notifications: NotificationCenter
    /// Exists only while a drag is over the island.
    private var activation: (any NSObjectProtocol)?
    private let references = FileReferences()
    /// The last drop. The next one waits for it, so that both see the same Shelf.
    private var reading: Task<Void, Never>?
    private var isStopped = false

    init(store: IslandStore, notifications: NotificationCenter = .default) {
        self.store = store
        self.notifications = notifications
    }

    func stop() {
        isStopped = true
        reading = nil
        endWatch()
    }

    /// Never offers a move, because the original must stay where it is.
    func enter(_ pasteboard: NSPasteboard, allowed: NSDragOperation, isOwnDrag: Bool) -> NSDragOperation {
        let operation: NSDragOperation =
            allowed.contains(.link) ? .link : allowed.contains(.copy) ? .copy : []
        let count = max(urls(on: pasteboard).count, promises(on: pasteboard))
        guard !isStopped, !isOwnDrag, count > 0, operation != [] else { return [] }
        store.send(.dragEntered(files: count))
        guard store.state.isDropTarget else { return [] }
        watchActivation()
        return operation
    }

    /// The target never waits for the files, because a disk of the network can take forever to answer.
    func exit() {
        endWatch()
        store.send(.dragExited)
    }

    /// macOS makes this app active when a drag rests on the island for about a second. The user still works in
    /// the other app.
    private func watchActivation() {
        guard activation == nil else { return }
        frontApp.remember()
        activation = notifications.addObserver(
            forName: NSApplication.didBecomeActiveNotification, object: nil, queue: nil
        ) { [frontApp] _ in
            MainActor.assumeIsolated { frontApp.giveBack() }
        }
    }

    private func endWatch() {
        guard let activation else { return }
        notifications.removeObserver(activation)
        self.activation = nil
        frontApp.giveBack()
    }

    /// Never asks for a promised file, because that writes one.
    func drop(_ pasteboard: NSPasteboard) -> Bool {
        guard !isStopped else { return false }
        exit()
        let urls = urls(on: pasteboard)
        guard !urls.isEmpty else {
            store.send(.shelf(.dropped([], duplicates: 0, rejected: max(promises(on: pasteboard), 1))))
            return false
        }
        add(urls)
        return true
    }

    /// Reads the files away from the main thread.
    func add(_ urls: [URL]) {
        reading = Task { [previous = reading, references, weak self] in
            await previous?.value
            guard let items = self?.store.state.shelf.items else { return }
            let event = await Task.detached { references.drop(urls, on: items) }.value
            guard let self, !isStopped else { return }
            store.send(.shelf(event))
        }
    }

    private func urls(on pasteboard: NSPasteboard) -> [URL] {
        pasteboard.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true])
            as? [URL] ?? []
    }

    private func promises(on pasteboard: NSPasteboard) -> Int {
        pasteboard.pasteboardItems?.count { $0.availableType(from: Self.promiseTypes) != nil } ?? 0
    }
}
