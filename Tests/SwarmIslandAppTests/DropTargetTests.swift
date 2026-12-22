import AppKit
import SwarmIslandCore
import Testing

@testable import SwarmIslandApp

/// A pasteboard of its own, so that a test never touches the real one.
@MainActor
private func pasteboard(_ write: (NSPasteboard) -> Void) -> NSPasteboard {
    let pasteboard = NSPasteboard.withUniqueName()
    pasteboard.clearContents()
    write(pasteboard)
    return pasteboard
}

@MainActor
private func files(_ urls: URL...) -> NSPasteboard {
    pasteboard { $0.writeObjects(urls.map { $0 as NSURL }) }
}

/// What a browser offers for a picture: a promise of a file, and the picture itself.
@MainActor
private func promise() -> NSPasteboard {
    pasteboard {
        let item = NSPasteboardItem()
        item.setString("public.png", forType: .init(NSFilePromiseReceiver.readableDraggedTypes[0]))
        item.setString("https://example.com/a.png", forType: .URL)
        $0.writeObjects([item])
    }
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct DropTargetTests {
        private let file: URL

        init() throws {
            file = FileManager.default.temporaryDirectory.appending(path: "Plan-\(UUID().uuidString).pdf")
            try Data("text".utf8).write(to: file)
        }

        private func closedIsland() -> OpenIsland {
            let island = OpenIsland()
            island.store.send(.escape)
            return island
        }

        // Covers: REQ-SHELF-002
        @Test func thePanelTakesFilesAndPromisesOnly() {
            let island = closedIsland()
            defer { island.presenter.stop() }

            let types = Set(island.panel.contentView?.registeredDraggedTypes ?? [])

            #expect(types.contains(.fileURL))
            #expect(types.isSuperset(of: NSFilePromiseReceiver.readableDraggedTypes.map { .init($0) }))
            #expect(types.isDisjoint(with: [.string, .URL, .png, .html]))
        }

        // Covers: SCN-SHELF-002-1
        @Test func aDragThatPassesOpensTheTargetWithoutTheKeyboard() async {
            let island = closedIsland()
            defer { island.presenter.stop() }
            let before = island.store.state

            #expect(
                island.presenter.dropTarget.enter(
                    files(file), allowed: [.copy, .link, .move], isOwnDrag: false) == .link)
            #expect(Layout.mode(for: island.store.state) == .drop)
            await wait { island.panel.frame.width == 400 }
            #expect(island.panel.frame.width == 400)
            #expect(!island.panel.isKeyWindow)
            #expect(island.texts.contains { $0.contains("Keep in Shelf") })

            island.presenter.dropTarget.exit()
            #expect(island.store.state == before)
            await wait { island.panel.frame.width == 200 }
            #expect(island.panel.frame.width == 200)
        }

        // Covers: REQ-SHELF-002
        @Test func theOperationIsNeverAMove() {
            let island = closedIsland()
            defer { island.presenter.stop() }
            func operation(_ allowed: NSDragOperation) -> NSDragOperation {
                defer { island.presenter.dropTarget.exit() }
                return island.presenter.dropTarget.enter(files(file), allowed: allowed, isOwnDrag: false)
            }

            #expect(operation([.copy, .move]) == .copy)
            #expect(operation([.link, .move]) == .link)
            #expect(operation(.move) == [])
        }

        // Covers: REQ-SHELF-002
        @Test func ourOwnDragTextAndLinksDoNotOpenTheTarget() {
            let island = closedIsland()
            defer { island.presenter.stop() }
            let target = island.presenter.dropTarget
            let link = pasteboard { $0.setString("https://example.com/a.pdf", forType: .URL) }
            let text = pasteboard { $0.setString("text", forType: .string) }

            #expect(target.enter(files(file), allowed: .every, isOwnDrag: true) == [])
            #expect(target.enter(link, allowed: .every, isOwnDrag: false) == [])
            #expect(target.enter(text, allowed: .every, isOwnDrag: false) == [])

            #expect(!island.store.state.isDropTarget)
        }

        // Covers: REQ-SHELF-001, SCN-HOME-004-1
        @Test func aDropAddsTheFileAndShowsTheMessage() async {
            let island = closedIsland()
            defer { island.presenter.stop() }
            let target = island.presenter.dropTarget
            _ = target.enter(files(file), allowed: .every, isOwnDrag: false)

            #expect(target.drop(files(file)))
            target.exit()  // AppKit ends the drag before the file is read. The target stays until then.
            #expect(island.store.state.isDropTarget)
            await wait { island.store.state.hud != nil }

            #expect(island.store.state.shelf.items.map(\.name) == [file.lastPathComponent])
            #expect(island.store.state.hud?.title == "Added to Shelf")
            #expect(!island.store.state.isDropTarget)
            #expect(island.store.state.presentation == .closed)
            #expect(!island.panel.isKeyWindow)
        }

        // Two fast drops must see each other.
        // Covers: SCN-SHELF-001-2
        @Test func twoFastDropsOfOneFileAddItOnce() async {
            let island = closedIsland()
            defer { island.presenter.stop() }
            let target = island.presenter.dropTarget

            #expect(target.drop(files(file)))
            #expect(target.drop(files(file)))
            await wait { island.store.state.hud?.title == "Already on Shelf" }

            #expect(island.store.state.shelf.items.count == 1)
            #expect(island.store.state.hud?.title == "Already on Shelf")
        }

        // Covers: SCN-SHELF-001-3
        @Test func aPromiseIsRefusedAndWritesNoFile() {
            let island = closedIsland()
            defer { island.presenter.stop() }
            let target = island.presenter.dropTarget

            #expect(target.enter(promise(), allowed: .every, isOwnDrag: false) != [])
            #expect(!target.drop(promise()))

            #expect(island.store.state.hud?.title == "Not a file on this Mac")
            #expect(island.store.state.shelf.items.isEmpty)
            #expect(!island.store.state.isDropTarget)
        }

        // Covers: SCN-RES-001-2
        // Stopped: DropTarget
        @Test func aStoppedTargetNoLongerAnswers() async {
            let island = closedIsland()
            let target = island.presenter.dropTarget
            let beforeStop = target.drop(files(file))
            island.presenter.stop()

            let operation = target.enter(files(file), allowed: .every, isOwnDrag: false)
            let afterStop = target.drop(files(file))
            await wait(until: { false }, turns: 20)

            #expect(beforeStop && !afterStop)
            #expect(operation == [])
            #expect(island.store.state.shelf.items.isEmpty)
        }
    }
}
