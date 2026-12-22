import Foundation
import SwarmIslandCore
import Testing

@testable import SwarmIslandSystem

/// Real files in a folder that goes away with the test.
private final class Folder {
    let url: URL

    init() throws {
        url = FileManager.default.temporaryDirectory.appending(path: "shelf-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
    }

    deinit { try? FileManager.default.removeItem(at: url) }

    func file(_ name: String, _ text: String = "text") throws -> URL {
        let file = url.appending(path: name)
        try Data(text.utf8).write(to: file)
        return file
    }

    func folder(_ name: String) throws -> URL {
        let folder = url.appending(path: name, directoryHint: .isDirectory)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder
    }

    func setPermissions(_ mode: Int, of url: URL) throws {
        try FileManager.default.setAttributes([.posixPermissions: mode], ofItemAtPath: url.path)
    }
}

struct FileReferencesTests {
    private let references = FileReferences()

    private func add(_ urls: [URL], to items: [ShelfItem] = []) throws -> (
        items: [ShelfItem], duplicates: Int, rejected: Int
    ) {
        guard case .dropped(let items, let duplicates, let rejected) = references.drop(urls, on: items)
        else { throw CocoaError(.featureUnsupported) }
        return (items, duplicates, rejected)
    }

    private func item(_ url: URL) throws -> ShelfItem { try #require(try add([url]).items.first) }

    // Covers: REQ-SHELF-001
    @Test func aFileAndAFolderHaveTheirTexts() throws {
        let folder = try Folder()

        let items = try add([
            folder.file("Plan.pdf", "12345"), folder.folder("Photos"), folder.file("README"),
        ])
        .items

        #expect(items.map(\.name) == ["Plan.pdf", "Photos", "README"])
        #expect(items.map(\.kindLabel) == ["PDF", "Folder", "Document"])
        #expect(items.map(\.byteCount) == [5, nil, 4])
        #expect(items.allSatisfy { $0.status == .available })
        #expect(Set(items.map(\.id)).count == 3)
    }

    // Covers: REQ-UI-007
    @Test func anUnknownSuffixIsAPartOfTheNameAndNoKind() throws {
        let folder = try Folder()
        let item = try item(folder.file("Salary.Anna-Schmidt"))

        #expect(item.kindLabel == "Document")
    }

    // Covers: SCN-SHELF-003-1
    @Test func aRenamedFileKeepsItsReferenceAndShowsTheNewName() throws {
        let folder = try Folder()
        let old = try folder.file("Old.pdf")
        let before = try item(old)
        let new = folder.url.appending(path: "New.pdf")
        try FileManager.default.moveItem(at: old, to: new)

        let after = try #require(references.refresh([before]).first)

        #expect(after.id == before.id)
        #expect(after.name == "New.pdf")
        #expect(after.status == .available)
        #expect(references.url(of: after)?.resolvingSymlinksInPath() == new.resolvingSymlinksInPath())
    }

    // Covers: REQ-SHELF-003
    @Test func aMovedFileKeepsItsReference() throws {
        let folder = try Folder()
        let old = try folder.file("Plan.pdf")
        let before = try item(old)
        let new = try folder.folder("Sub").appending(path: "Plan.pdf")
        try FileManager.default.moveItem(at: old, to: new)

        let after = try #require(references.refresh([before]).first)

        #expect(after.status == .available)
        #expect(references.url(of: after)?.resolvingSymlinksInPath() == new.resolvingSymlinksInPath())
    }

    // Covers: SCN-SHELF-003-2
    @Test func aDeletedFileIsMissingAndKeepsItsName() throws {
        let folder = try Folder()
        let file = try folder.file("Plan.pdf")
        let before = try item(file)
        try FileManager.default.removeItem(at: file)

        let after = try #require(references.refresh([before]).first)

        #expect(after.status == .missing)
        #expect(after.name == "Plan.pdf")
        #expect(references.url(of: after) == nil)

        _ = try folder.file("Plan.pdf")
        #expect(references.refresh([after]).first?.status == .available)
    }

    // Covers: REQ-SHELF-003
    @Test func aFolderWithoutReadPermissionIsDenied() throws {
        let folder = try Folder()
        let closed = try folder.folder("Closed")
        let before = try item(closed)
        try folder.setPermissions(0o000, of: closed)
        defer { try? folder.setPermissions(0o755, of: closed) }

        let after = try #require(references.refresh([before]).first)

        #expect(after.status == .denied)
        #expect(references.url(of: after) == nil)
    }

    // Covers: SCN-SHELF-001-2
    @Test func aFileOnShelfIsADuplicateAlsoAfterARename() throws {
        let folder = try Folder()
        let old = try folder.file("Old.pdf")
        let shelf = try add([old]).items
        let new = folder.url.appending(path: "New.pdf")
        try FileManager.default.moveItem(at: old, to: new)

        let result = try add([new, folder.file("Other.pdf")], to: shelf)

        #expect(result.items.map(\.name) == ["Other.pdf"])
        #expect(result.duplicates == 1)
        #expect(result.rejected == 0)
    }

    // Two names of one file on the disk are the same file.
    // Covers: REQ-SHELF-001
    @Test func twoHardLinksAreOneFile() throws {
        let folder = try Folder()
        let first = try folder.file("First.pdf")
        let second = folder.url.appending(path: "Second.pdf")
        try FileManager.default.linkItem(at: first, to: second)

        let result = try add([first, second, first])

        #expect(result.items.map(\.name) == ["First.pdf"])
        #expect(result.duplicates == 2)
    }

    // The same text in two files makes no duplicate.
    // Covers: REQ-SHELF-001
    @Test func aCopyIsAnotherFile() throws {
        let folder = try Folder()
        let first = try folder.file("First.pdf")
        let copy = folder.url.appending(path: "Copy.pdf")
        try FileManager.default.copyItem(at: first, to: copy)

        #expect(try add([first, copy]).items.count == 2)
    }

    // Covers: SCN-SHELF-001-3
    @Test func onlyExistingFilesAreAccepted() throws {
        let folder = try Folder()
        let web = try #require(URL(string: "https://example.com/a.pdf"))

        let result = try add([web, folder.url.appending(path: "nothing.pdf"), folder.file("Plan.pdf")])

        #expect(result.items.map(\.name) == ["Plan.pdf"])
        #expect(result.rejected == 2)
    }

    // Covers: REQ-SHELF-001
    @Test func theOriginalStaysAsItWas() throws {
        let folder = try Folder()
        let file = try folder.file("Plan.pdf", "text")
        let keys: Set<URLResourceKey> = [.contentModificationDateKey, .attributeModificationDateKey]
        let before = try file.resourceValues(forKeys: keys)

        let shelf = try add([file]).items
        _ = references.refresh(shelf)
        _ = references.url(of: shelf[0])

        let after = try URL(filePath: file.path).resourceValues(forKeys: keys)
        #expect(after.contentModificationDate == before.contentModificationDate)
        #expect(after.attributeModificationDate == before.attributeModificationDate)
        #expect(try Data(contentsOf: file) == Data("text".utf8))
        #expect(try FileManager.default.contentsOfDirectory(atPath: folder.url.path) == ["Plan.pdf"])
    }
}
