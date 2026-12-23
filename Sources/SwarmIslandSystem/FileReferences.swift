// Implements: REQ-SHELF-001
// Implements: REQ-SHELF-003
import Foundation
import SwarmIslandCore
import UniformTypeIdentifiers

/// Turns files into references and back. It reads, and never changes an original. Each call can touch the
/// disk, so call it away from the main thread.
public struct FileReferences: Sendable {
    private static let keys: Set<URLResourceKey> = [
        .fileResourceIdentifierKey, .volumeIdentifierKey, .isDirectoryKey, .isPackageKey, .fileSizeKey,
        .isReadableKey,
    ]

    public init() {}

    /// Makes a reference for each file that is not on Shelf yet.
    public func drop(_ urls: [URL], on items: [ShelfItem]) -> ShelfEvent {
        var known = items.compactMap { try? resolve($0) }.map(Identity.init)
        var new: [ShelfItem] = []
        var duplicates = 0
        var rejected = 0
        for url in urls {
            // The Finder can send a URL with a file number in place of the path.
            let url = (url as NSURL).filePathURL ?? url
            guard url.isFileURL, let values = try? url.resourceValues(forKeys: Self.keys),
                let bookmark = try? url.bookmarkData(options: .minimalBookmark)
            else {
                rejected += 1
                continue
            }
            let identity = Identity(File(url: url, values: values))
            guard !known.contains(identity) else {
                duplicates += 1
                continue
            }
            known.append(identity)
            var item = ShelfItem(id: UUID(), bookmark: bookmark, name: "", kindLabel: "", byteCount: nil)
            item.describe(File(url: url, values: values))
            new.append(item)
        }
        return .dropped(new, duplicates: duplicates, rejected: rejected)
    }

    /// Looks at each file again. A missing one keeps its last name.
    public func refresh(_ items: [ShelfItem]) -> [ShelfItem] {
        items.map { old in
            var item = old
            do {
                item.describe(try resolve(old))
            } catch let error as CocoaError where error.code == .fileReadNoPermission {
                item.status = .denied
            } catch {
                item.status = .missing
            }
            return item
        }
    }

    /// Nil when the file cannot be used now.
    public func url(of item: ShelfItem) -> URL? {
        guard let file = try? resolve(item), file.values.isReadable == true else { return nil }
        return file.url
    }

    fileprivate struct File {
        var url: URL
        var values: URLResourceValues
    }

    private func resolve(_ item: ShelfItem) throws -> File {
        var isStale = false  // The bookmark still finds the file, so it needs no new one.
        let url = try URL(
            resolvingBookmarkData: item.bookmark, options: [.withoutUI, .withoutMounting],
            bookmarkDataIsStale: &isStale)
        return File(url: url, values: try url.resourceValues(forKeys: Self.keys))
    }

    /// The file on its disk, whatever its path is.
    private struct Identity: Equatable {
        var file: (any NSObjectProtocol)?
        var volume: (any NSObjectProtocol)?

        init(_ file: File) {
            self.file = file.values.fileResourceIdentifier
            volume = file.values.volumeIdentifier
        }

        static func == (left: Identity, right: Identity) -> Bool {
            guard let file = left.file, let volume = left.volume else { return false }
            return file.isEqual(right.file) && volume.isEqual(right.volume)
        }
    }
}

extension ShelfItem {
    fileprivate mutating func describe(_ file: FileReferences.File) {
        let isFolder = file.values.isDirectory == true && file.values.isPackage != true
        // Private mode shows the kind, and an unknown suffix can be a part of the name.
        let suffix = file.url.pathExtension
        let isKnown = UTType(filenameExtension: suffix)?.isDeclared == true
        name = file.url.lastPathComponent
        kindLabel = isFolder ? "Folder" : isKnown ? suffix.uppercased() : "Document"
        byteCount = file.values.fileSize.map(Int64.init)
        status = file.values.isReadable == true ? .available : .denied
    }
}
