// Implements: REQ-SHELF-001
// Implements: REQ-SHELF-004
import Foundation

/// A reference to a file. It never holds the path or the content.
public struct ShelfItem: Equatable, Sendable, Identifiable {
    public enum Status: Equatable, Sendable { case available, missing, denied }

    public var id: UUID
    public var bookmark: Data
    public var name: String
    /// "PDF" or "Folder".
    public var kindLabel: String
    public var byteCount: Int64?
    public var status: Status

    public init(
        id: UUID, bookmark: Data, name: String, kindLabel: String, byteCount: Int64?,
        status: Status = .available
    ) {
        self.id = id
        self.bookmark = bookmark
        self.name = name
        self.kindLabel = kindLabel
        self.byteCount = byteCount
        self.status = status
    }

    /// The name, or only the kind in Private mode.
    public func shownName(isPrivate: Bool) -> String {
        guard isPrivate else { return name }
        return kindLabel == "Folder" ? kindLabel : "\(kindLabel) file"
    }
}

public enum ShelfEvent: Equatable, Sendable {
    case dropped([ShelfItem], duplicates: Int, rejected: Int)
    case refreshed([ShelfItem])
    case toggled(UUID)
    case remove(Set<UUID>)
    case undoRemove
    /// The selected files are on the pasteboard.
    case copied
}

/// At most four references, in memory only.
public struct Shelf: Equatable, Sendable {
    public static let limit = 4

    /// Why the last files were not added, or what a button did. Only the open Shelf shows it.
    public enum Note: Equatable, Sendable {
        case drop(Hud.Symbol, String, String)
        /// The files and not a finished text, because Private mode can change while it is visible.
        case copied([ShelfItem])

        public var symbol: Hud.Symbol {
            switch self {
            case .drop(let symbol, _, _): symbol
            case .copied: .done
            }
        }

        public func text(isPrivate: Bool) -> String {
            switch self {
            case .drop(_, let title, let detail): "\(title). \(detail)"
            case .copied(let files): "Copied \(Shelf.name(of: files, isPrivate: isPrivate))"
            }
        }
    }

    /// One name in quotation marks, or the number of files.
    public static func name(of files: [ShelfItem], isPrivate: Bool) -> String {
        files.count == 1 ? "“\(files[0].shownName(isPrivate: isPrivate))”" : count(files.count)
    }

    static func count(_ files: Int) -> String { files == 1 ? "1 file" : "\(files) files" }

    private struct Removal: Equatable, Sendable {
        var position: Int
        var item: ShelfItem
        var wasSelected: Bool
    }

    public var items: [ShelfItem] = []
    public var selection: Set<UUID> = []
    public fileprivate(set) var note: Note?
    private var removal: [Removal] = []

    public init() {}

    public var selected: [ShelfItem] { items.filter { selection.contains($0.id) } }
    /// The files that Undo brings back.
    public var removed: [ShelfItem] { removal.map(\.item) }
    public var canUseSelection: Bool {
        !selected.isEmpty && selected.allSatisfy { $0.status == .available }
    }

    fileprivate mutating func add(_ new: [ShelfItem]) {
        items += new
        removal = []
    }

    fileprivate mutating func refresh(_ fresh: [ShelfItem]) {
        items = items.map { old in fresh.first { $0.id == old.id } ?? old }
    }

    fileprivate mutating func toggle(_ id: UUID) {
        guard items.contains(where: { $0.id == id }) else { return }
        if selection.remove(id) == nil { selection.insert(id) }
    }

    fileprivate mutating func remove(_ ids: Set<UUID>) {
        let found = items.enumerated().filter { ids.contains($0.element.id) }
        guard !found.isEmpty else { return }
        removal = found.map {
            Removal(position: $0.offset, item: $0.element, wasSelected: selection.contains($0.element.id))
        }
        items.removeAll { ids.contains($0.id) }
        selection.subtract(ids)
    }

    fileprivate mutating func undoRemove() {
        // From the first position on, so that each position is right again when its file returns.
        for old in removal {
            items.insert(old.item, at: old.position)
            if old.wasSelected { selection.insert(old.item.id) }
        }
        removal = []
    }

    /// Undo and the note belong to one visit of the Shelf screen.
    mutating func endVisit() {
        removal = []
        note = nil
    }
}

extension IslandState {
    mutating func handle(_ event: ShelfEvent, now: Date) {
        switch event {
        case .dropped(let items, let duplicates, let rejected):
            shelf.note = nil
            drop(items, duplicates: duplicates, rejected: rejected, now: now)
        case .refreshed(let items):
            shelf.refresh(items)
        case .toggled(let id):
            shelf.toggle(id)
        case .remove(let ids):
            shelf.note = nil
            shelf.remove(ids)
        case .undoRemove:
            shelf.undoRemove()
        case .copied:
            shelf.note = .copied(shelf.selected)
        }
    }

    /// One decision: when the new files do not all fit, none is added.
    private mutating func drop(_ items: [ShelfItem], duplicates: Int, rejected: Int, now: Date) {
        if items.isEmpty {
            guard duplicates + rejected > 0 else { return }
            if duplicates > 0 {
                report(.done, "Already on Shelf", Shelf.count(duplicates), now: now)
            } else {
                report(.warning, "Not a file on this Mac", "Nothing was added.", now: now)
            }
        } else if shelf.items.count + items.count > Shelf.limit {
            report(
                .warning, "Shelf is full", "It holds \(Shelf.limit) files. Nothing was added.", now: now)
        } else {
            shelf.add(items)
            var parts = [
                items.count == 1
                    ? items[0].shownName(isPrivate: settings.privateMode) : Shelf.count(items.count)
            ]
            if duplicates > 0 { parts.append("\(duplicates) already there") }
            if rejected > 0 { parts.append("\(rejected) not a file") }
            confirm(.done, "Added to Shelf", parts.joined(separator: " · "), now: now)
        }
    }

    private mutating func report(_ symbol: Hud.Symbol, _ title: String, _ detail: String, now: Date) {
        if case .open = presentation {
            // No message covers an open island, so its Shelf screen says why.
            presentation = .open(.shelf)
            shelf.note = .drop(symbol, title, detail)
        }
        confirm(symbol, title, detail, now: now)
    }
}
