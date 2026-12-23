import AppKit
import SwarmIslandCore
import Testing

@testable import SwarmIslandApp

extension WindowTests {
    @MainActor @Suite(.serialized)
    final class ShelfViewTests {
        private let folder: URL
        private let island = OpenIsland()
        private let pasteboard = NSPasteboard.withUniqueName()
        private var revealed: [URL] = []

        init() throws {
            folder = FileManager.default.temporaryDirectory.appending(path: "shelf-\(UUID().uuidString)")
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            island.presenter.shelfFiles.pasteboard = pasteboard
            island.presenter.shelfFiles.reveal = { [weak self] in self?.revealed = $0 }
        }

        isolated deinit {
            island.presenter.stop()
            try? FileManager.default.removeItem(at: folder)
        }

        /// Puts real files on Shelf and opens its screen.
        private func shelf(_ names: String...) async throws -> [URL] {
            let urls = names.map { folder.appending(path: $0) }
            for url in urls { try Data("12345".utf8).write(to: url) }
            island.presenter.dropTarget.add(urls)
            await wait { island.store.state.shelf.items.count == names.count }
            await island.show(.shelf)
            return urls
        }

        private func select(_ positions: Int...) async {
            for position in positions {
                island.store.send(.shelf(.toggled(island.store.state.shelf.items[position].id)))
            }
            await wait { island.isEnabled("Remove") == true }
        }

        private func paths(_ urls: [URL]) -> [String] { urls.map { $0.resolvingSymlinksInPath().path } }

        // Covers: REQ-SHELF-001
        @Test func anEmptyShelfSaysHowToUseIt() async throws {
            await island.show(.shelf)

            #expect(island.texts.contains("Drop a file on the notch to keep it here"))
            #expect(island.texts.contains("SwarmIsland keeps a reference, never a copy."))
            #expect(island.isEnabled("Choose files…") == true)
            #expect(island.isEnabled("Copy") == nil)
        }

        // Covers: REQ-SHELF-004
        @Test func theButtonsNeedASelection() async throws {
            _ = try await shelf("Plan.pdf", "Notes.txt")
            let buttons = ["Copy", "Share…", "Show in Finder", "Remove"]
            #expect(island.texts.contains { $0.hasPrefix("Plan.pdf, PDF · 5 bytes") })
            #expect(buttons.map { island.isEnabled($0) } == [false, false, false, false])

            // The first row has the keyboard.
            try island.press(" ", code: 49)
            await wait { island.isEnabled("Copy") == true }

            #expect(island.store.state.shelf.selected.map(\.name) == ["Plan.pdf"])
            #expect(buttons.map { island.isEnabled($0) } == [true, true, true, true])
        }

        // Covers: SCN-SHELF-004-1
        @Test func copyWritesTheSelectedFilesAndKeepsThem() async throws {
            let urls = try await shelf("Plan.pdf", "Notes.txt", "Other.txt")
            await select(0, 1)

            island.presenter.shelfFiles.copySelection()
            await wait { island.store.state.shelf.note != nil }

            let copied = pasteboard.readObjects(forClasses: [NSURL.self]) as? [URL] ?? []
            #expect(paths(copied) == paths(Array(urls[0...1])))
            #expect(island.store.state.shelf.items.count == 3)
            #expect(island.store.state.shelf.note?.text(isPrivate: false) == "Copied 2 files")
        }

        /// The next look at the files waits for `answer()`, as on a slow disk.
        private func slowDisk() -> () -> Void {
            let (stream, answer) = AsyncStream<Void>.makeStream()
            let look = island.presenter.shelfFiles.look
            island.presenter.shelfFiles.look = { items in
                for await _ in stream {}
                return await look(items)
            }
            return { answer.finish() }
        }

        // Covers: REQ-SHELF-004, SCN-UI-007-1
        // Stopped: ShelfFiles
        @Test(arguments: ["close", "reopen", "selection", "stop"])
        func aLateAnswerOfTheDiskCopiesNothing(change: String) async throws {
            _ = try await shelf("Plan.pdf", "Notes.txt")
            await select(0)
            pasteboard.clearContents()
            pasteboard.setString("mine", forType: .string)
            let answer = slowDisk()
            island.presenter.shelfFiles.copySelection()
            await wait(until: { false }, turns: 5)

            switch change {
            case "selection":
                island.store.send(.shelf(.toggled(island.store.state.shelf.items[1].id)))
            case "stop":
                island.presenter.shelfFiles.stop()
                island.presenter.shelfFiles.copySelection()
            default:
                island.store.send(.escape)
                await wait { island.panel.frame.width == 200 }
                if change == "reopen" {
                    island.store.send(.clicked)
                    await island.show(.shelf)
                }
            }
            answer()
            await wait(until: { false }, turns: 20)

            #expect(pasteboard.string(forType: .string) == "mine")
        }

        // Covers: SCN-UI-007-2
        @Test func aLateIconIsNotPersonalInPrivateMode() async throws {
            _ = try await shelf("Plan.pdf")
            let item = island.store.state.shelf.items[0]
            let answer = slowDisk()
            let files = island.presenter.shelfFiles
            var asked = 0
            files.fileIcon = { _ in
                asked += 1
                return NSImage()
            }
            let icon = Task { await files.icon(of: item) }
            await wait(until: { false }, turns: 5)
            var settings = IslandSettings()
            settings.privateMode = true

            island.store.send(.settingsChanged(settings))
            answer()

            #expect(await icon.value != nil)
            #expect(asked == 0)
        }

        // Covers: REQ-SHELF-004
        @Test func onlyOnePanelOpens() async throws {
            var panels = 0
            let (stream, answer) = AsyncStream<Void>.makeStream()
            island.presenter.shelfFiles.chooseURLs = {
                panels += 1
                for await _ in stream {}
                return []
            }
            await island.show(.shelf)

            island.presenter.shelfFiles.choose()
            island.presenter.shelfFiles.choose()
            await wait { panels > 0 }
            await wait(until: { false }, turns: 5)
            answer.finish()
            await wait { !island.store.state.awaitingSystemPrompt }

            #expect(panels == 1)
        }

        // Covers: REQ-SHELF-004
        @Test func showInFinderGetsTheSelectedFile() async throws {
            let urls = try await shelf("Plan.pdf", "Notes.txt")
            await select(1)

            island.presenter.shelfFiles.showInFinder()
            await wait { !revealed.isEmpty }

            #expect(paths(revealed) == paths([urls[1]]))
        }

        // The file goes away while the screen is open, so the check just before the use finds it.
        // Covers: SCN-SHELF-003-2
        @Test func aMissingFileStopsTheCopyAndKeepsItsRow() async throws {
            let urls = try await shelf("Plan.pdf", "Notes.txt")
            await select(0, 1)
            try FileManager.default.removeItem(at: urls[0])

            island.presenter.shelfFiles.copySelection()
            await wait { island.isEnabled("Copy") == false }

            #expect(pasteboard.pasteboardItems?.isEmpty != false)
            #expect(island.isEnabled("Copy") == false)
            #expect(island.isEnabled("Share…") == false)
            #expect(island.texts.contains { $0.contains("The file was moved or is gone") })
            #expect(island.isEnabled("Remove Plan.pdf") == true)
        }

        // Covers: SCN-SHELF-003-2, SCN-SHELF-003-1
        @Test func openingTheShelfLooksAtTheFilesAgain() async throws {
            let urls = try await shelf("Plan.pdf", "Old.txt")
            island.store.send(.back)
            await wait { island.texts.contains("Shelf, 2 files") }
            try FileManager.default.removeItem(at: urls[0])
            try FileManager.default.moveItem(at: urls[1], to: folder.appending(path: "New.txt"))

            await island.show(.shelf)
            await wait { island.store.state.shelf.items[0].status == .missing }

            #expect(island.store.state.shelf.items.map(\.status) == [.missing, .available])
            #expect(island.store.state.shelf.items.map(\.name) == ["Plan.pdf", "New.txt"])
        }

        // Covers: SCN-SHELF-004-2
        @Test func removeOffersUndoWithTheKeyboard() async throws {
            _ = try await shelf("1.txt", "2.txt", "3.txt")
            await select(1)

            island.store.send(.shelf(.remove(island.store.state.shelf.selection)))
            await wait { island.texts.contains("Undo") }
            #expect(island.texts.contains("Removed “2.txt”. The original is unchanged."))
            await wait(until: { false }, turns: 10)
            try island.press(" ", code: 49)
            await wait { island.store.state.shelf.items.count == 3 }

            #expect(island.store.state.shelf.items.map(\.name) == ["1.txt", "2.txt", "3.txt"])
        }

        // Covers: REQ-SHELF-004
        @Test func aDragTakesTheSelectionOnlyFromASelectedRow() async throws {
            let urls = try await shelf("1.txt", "2.txt", "3.txt")
            await select(0, 2)
            let ids = island.store.state.shelf.items.map(\.id)
            let files = island.presenter.shelfFiles

            #expect(await paths(files.urlsToDrag(from: ids[0])) == paths([urls[0], urls[2]]))
            #expect(await paths(files.urlsToDrag(from: ids[1])) == paths([urls[1]]))
            #expect(DragIconView.operations == [.copy, .link])

            try FileManager.default.removeItem(at: urls[2])
            #expect(await files.urlsToDrag(from: ids[0]).isEmpty)
            #expect(island.store.state.shelf.items[2].status == .missing)
        }

        // Covers: REQ-SHELF-001
        @Test func theChosenFilesArriveAndTheIslandStaysOpen() async throws {
            let file = folder.appending(path: "Plan.pdf")
            try Data("text".utf8).write(to: file)
            island.presenter.shelfFiles.chooseURLs = { [island] in
                #expect(island.store.state.awaitingSystemPrompt)
                island.panel.resignKey()
                #expect(island.store.state.presentation == .open(.shelf))
                return [file]
            }
            await island.show(.shelf)

            island.presenter.shelfFiles.choose()
            await wait { !island.store.state.shelf.items.isEmpty }

            #expect(island.store.state.shelf.items.map(\.name) == ["Plan.pdf"])
            #expect(!island.store.state.awaitingSystemPrompt)
            #expect(island.panel.isKeyWindow)
        }

        // Covers: REQ-UI-007
        @Test func privateModeShowsOnlyTheKind() async throws {
            _ = try await shelf("Plan.pdf")
            var settings = IslandSettings()
            settings.privateMode = true
            island.store.send(.settingsChanged(settings))
            await wait { island.texts.contains { $0.hasPrefix("PDF file") } }

            #expect(island.texts.contains { $0.hasPrefix("PDF file") })
            #expect(!island.texts.contains { $0.contains("Plan") })
        }

        // The picker is a view of macOS above the screen that the user shares.
        // Covers: SCN-UI-007-2, REQ-SHELF-004
        @Test func theSharePickerGetsAGeneralTitleInPrivateMode() async throws {
            let urls = try await shelf("Plan.pdf")
            await select(0)
            let files = island.presenter.shelfFiles
            #expect(files.itemsToShare(urls) as? [URL] == urls)

            var settings = IslandSettings()
            settings.privateMode = true
            island.store.send(.settingsChanged(settings))

            let items = files.itemsToShare(urls) as? [NSPreviewRepresentingActivityItem]
            #expect(items?.map(\.title) == ["PDF file"])
            #expect(items?.first?.item as? URL == urls[0])
        }

        // Covers: REQ-HOME-001
        @Test func homeCountsTheFiles() async throws {
            await wait { island.texts.contains("Shelf, Empty") }
            #expect(island.texts.contains("Shelf, Empty"))
            _ = try await shelf("1.txt", "2.txt")
            island.store.send(.back)
            await wait { island.texts.contains("Shelf, 2 files") }
            #expect(island.texts.contains("Shelf, 2 files"))
        }
    }
}
