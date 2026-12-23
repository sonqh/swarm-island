import Foundation
import SwarmIslandCore
import Testing

private let now = Date(timeIntervalSinceReferenceDate: 0)

private func file(_ name: String) -> ShelfItem {
    ShelfItem(id: UUID(), bookmark: Data(name.utf8), name: name, kindLabel: "PDF", byteCount: 1)
}

private func files(_ count: Int) -> [ShelfItem] { (1...count).map { file("\($0).pdf") } }

struct ShelfTests {
    private func state(with items: [ShelfItem] = [], isOpen: Bool = false) -> IslandState {
        var state = IslandState()
        state.shelf.items = items
        if isOpen {
            send(.clicked, to: &state)
            send(.show(.shelf), to: &state)
        }
        return state
    }

    private func send(_ event: IslandEvent, to state: inout IslandState) {
        _ = IslandReducer.reduce(&state, event, now: now)
    }

    private func drop(
        _ items: [ShelfItem], duplicates: Int = 0, rejected: Int = 0, to state: inout IslandState
    ) {
        send(.shelf(.dropped(items, duplicates: duplicates, rejected: rejected)), to: &state)
    }

    // The table of D12: new files, duplicates, other things, then the symbol and the two texts.
    // Covers: REQ-SHELF-001, SCN-SHELF-001-2, SCN-SHELF-001-3
    @Test(arguments: [
        (1, 0, 0, Hud.Symbol.done, "Added to Shelf", "1.pdf"),
        (2, 0, 0, .done, "Added to Shelf", "2 files"),
        (1, 1, 0, .done, "Added to Shelf", "1.pdf · 1 already there"),
        (0, 1, 0, .done, "Already on Shelf", "1 file"),
        (0, 2, 0, .done, "Already on Shelf", "2 files"),
        (0, 0, 1, .warning, "Not a file on this Mac", "Nothing was added."),
        (1, 0, 1, .done, "Added to Shelf", "1.pdf · 1 not a file"),
        (5, 0, 0, .warning, "Shelf is full", "It holds 4 files. Nothing was added."),
    ])
    func eachDropHasItsMessage(
        count: Int, duplicates: Int, rejected: Int, symbol: Hud.Symbol, title: String, detail: String
    ) {
        var state = state()

        drop(count == 0 ? [] : files(count), duplicates: duplicates, rejected: rejected, to: &state)

        #expect(
            state.hud
                == Hud(symbol: symbol, title: title, detail: detail, until: now.addingTimeInterval(2.4)))
        #expect(state.shelf.items.count == (count > 4 ? 0 : count))
    }

    // Covers: SCN-SHELF-001-1
    @Test func aDropThatDoesNotFitAddsNothing() {
        let old = files(3)
        var state = state(with: old)

        drop(files(2), to: &state)
        #expect(state.shelf.items == old)
        #expect(state.hud?.title == "Shelf is full")

        let last = file("last.pdf")
        drop([last], to: &state)
        #expect(state.shelf.items == old + [last])
    }

    // No message covers an open island, so the Shelf screen shows what was not added.
    // Covers: REQ-SHELF-001
    @Test func theOpenShelfKeepsTheReasonUntilTheNextStep() {
        var state = state(with: files(4), isOpen: true)

        drop(files(1), to: &state)
        #expect(state.hud == nil)
        #expect(state.shelf.note?.text(isPrivate: false).hasPrefix("Shelf is full. ") == true)
        send(.shelf(.remove([state.shelf.items[0].id])), to: &state)
        #expect(state.shelf.note == nil)
        drop(files(1), to: &state)
        #expect(state.shelf.note == nil)  // The new row says it.

        drop([], rejected: 1, to: &state)
        #expect(state.shelf.note?.text(isPrivate: false).hasPrefix("Not a file on this Mac. ") == true)
        send(.back, to: &state)
        #expect(state.shelf.note == nil)
    }

    // Covers: SCN-SHELF-001-1
    @Test func aRefusedDropOnAnotherScreenOpensTheShelfWithItsReason() {
        var state = state(with: files(4))
        send(.clicked, to: &state)

        drop(files(1), to: &state)

        #expect(state.presentation == .open(.shelf))
        #expect(state.shelf.note?.text(isPrivate: false).hasPrefix("Shelf is full. ") == true)
    }

    // Covers: SCN-SHELF-004-2
    @Test(arguments: 0..<3)
    func undoReturnsAFileToItsPosition(position: Int) {
        let items = files(3)
        var state = state(with: items, isOpen: true)
        send(.shelf(.toggled(items[position].id)), to: &state)

        send(.shelf(.remove([items[position].id])), to: &state)
        #expect(state.shelf.items.count == 2)
        #expect(state.shelf.selection.isEmpty)
        #expect(state.shelf.removed == [items[position]])
        send(.shelf(.undoRemove), to: &state)

        #expect(state.shelf.items == items)
        #expect(state.shelf.selection == [items[position].id])
        #expect(state.shelf.removed.isEmpty)
    }

    // Covers: REQ-SHELF-004
    @Test func undoReturnsSeveralFilesInOrder() {
        let items = files(4)
        var state = state(with: items, isOpen: true)

        send(.shelf(.remove([items[0].id, items[2].id, items[3].id])), to: &state)
        #expect(state.shelf.items == [items[1]])
        send(.shelf(.undoRemove), to: &state)

        #expect(state.shelf.items == items)
    }

    // Covers: REQ-SHELF-004
    @Test func undoEndsWhenTheShelfChangesOrCloses() {
        let items = files(2)
        var changed = state(with: items, isOpen: true)
        send(.shelf(.remove([items[0].id])), to: &changed)
        var closed = changed

        drop(files(1), to: &changed)
        #expect(changed.shelf.removed.isEmpty)
        send(.shelf(.undoRemove), to: &changed)
        #expect(changed.shelf.items.count == 2)

        send(.escape, to: &closed)
        #expect(closed.shelf.removed.isEmpty)
        #expect(closed.shelf.items == [items[1]])
    }

    // Covers: REQ-SHELF-004
    @Test func theSelectionHoldsOnlyFilesOnShelf() {
        let items = files(2)
        var state = state(with: items, isOpen: true)

        send(.shelf(.toggled(items[0].id)), to: &state)
        send(.shelf(.toggled(items[1].id)), to: &state)
        #expect(state.shelf.selection == Set(items.map(\.id)))
        send(.shelf(.toggled(items[0].id)), to: &state)
        #expect(state.shelf.selection == [items[1].id])
        send(.shelf(.toggled(UUID())), to: &state)

        #expect(state.shelf.selection == [items[1].id])
    }

    // The check of the files can answer after a removal.
    // Covers: REQ-SHELF-003, SCN-SHELF-003-1
    @Test func aRefreshUpdatesTheRowsThatStillExist() {
        let items = files(2)
        var state = state(with: items, isOpen: true)
        var renamed = items
        renamed[0].name = "new.pdf"
        renamed[1].status = .missing

        send(.shelf(.remove([items[0].id])), to: &state)
        send(.shelf(.refreshed(renamed)), to: &state)

        #expect(state.shelf.items == [renamed[1]])
        #expect(state.shelf.removed == [items[0]])
    }

    // Covers: REQ-SHELF-003
    @Test func anUnavailableFileStopsEveryUse() {
        var items = files(2)
        items[1].status = .missing
        var shelf = Shelf()
        shelf.items = items
        #expect(!shelf.canUseSelection)

        shelf.selection = [items[0].id]
        #expect(shelf.canUseSelection)
        #expect(shelf.selected == [items[0]])
        shelf.selection.insert(items[1].id)

        #expect(!shelf.canUseSelection)
    }

    // Covers: REQ-UI-007
    @Test func thePrivateModeNamesOnlyTheKind() {
        var state = state()
        state.settings.privateMode = true

        drop([file("Secret.pdf")], to: &state)

        #expect(state.hud?.detail == "PDF file")
    }

    // Covers: SCN-UI-007-2
    @Test func privateModeAlsoHidesANameThatIsAlreadyVisible() {
        var state = state(with: [file("Secret.pdf")], isOpen: true)
        send(.shelf(.toggled(state.shelf.items[0].id)), to: &state)
        send(.shelf(.copied), to: &state)
        #expect(state.shelf.note?.text(isPrivate: false) == "Copied “Secret.pdf”")
        #expect(state.shelf.note?.text(isPrivate: true) == "Copied “PDF file”")

        send(.escape, to: &state)
        drop([file("Other.pdf")], to: &state)
        #expect(state.hud?.detail == "Other.pdf")
        var settings = IslandSettings()
        settings.privateMode = true
        send(.settingsChanged(settings), to: &state)
        #expect(state.hud == nil)
    }
}
