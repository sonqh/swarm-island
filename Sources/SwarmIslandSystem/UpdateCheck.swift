// Implements: REQ-REL-002
import Foundation

/// The answer to one check for updates.
public enum UpdateResult: Equatable, Sendable {
    case latest
    case available(version: String, page: URL)
    case failed
}

/// Asks GitHub for the latest release. It sends one request, reads two fields and downloads no file.
public struct UpdateCheck: Sendable {
    private static let address = "https://api.github.com/repos/sonqh/swarm-island/releases/latest"
    private static let pages = "https://github.com/sonqh/swarm-island/releases/tag/"

    static var configuration: URLSessionConfiguration {
        let configuration = URLSessionConfiguration.ephemeral
        // A cookie, a cached answer or a stored password could tell GitHub who asked before.
        configuration.httpCookieStorage = nil
        configuration.httpShouldSetCookies = false
        configuration.urlCache = nil
        configuration.urlCredentialStorage = nil
        // Decision 010/D1.
        configuration.timeoutIntervalForRequest = 10
        configuration.timeoutIntervalForResource = 10
        return configuration
    }

    private let version: String?
    private let protocols: [URLProtocol.Type]

    public init(
        version: String? = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String
    ) {
        self.init(version: version, protocols: [])
    }

    /// `protocols` takes the request away from the network in a test.
    init(version: String?, protocols: [URLProtocol.Type]) {
        self.version = version
        self.protocols = protocols
    }

    public func run() async -> UpdateResult {
        guard let installed = version.flatMap({ Self.numbers($0) }), let address = URL(string: Self.address)
        else { return .failed }
        var request = URLRequest(url: address)
        request.setValue("SwarmIsland", forHTTPHeaderField: "User-Agent")
        request.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
        // Without this, URLSession can send the languages of the user.
        request.setValue("en", forHTTPHeaderField: "Accept-Language")
        let configuration = Self.configuration
        configuration.protocolClasses = protocols + (configuration.protocolClasses ?? [])
        let session = URLSession(configuration: configuration)
        defer { session.finishTasksAndInvalidate() }

        guard let (data, response) = try? await session.data(for: request, delegate: NoRedirects()),
            (response as? HTTPURLResponse)?.statusCode == 200,
            let release = try? JSONDecoder().decode(Release.self, from: data),
            release.tag.hasPrefix("v"), let latest = Self.numbers(release.tag.dropFirst()),
            // Only the page of this tag. A prefix would also accept a path that leaves the releases with `..`.
            release.page == Self.pages + release.tag, let page = URL(string: release.page)
        else { return .failed }
        guard installed.lexicographicallyPrecedes(latest) else { return .latest }
        return .available(version: String(release.tag.dropFirst()), page: page)
    }

    /// Nil if `version` is not three numbers.
    private static func numbers(_ version: some StringProtocol) -> [Int]? {
        let parts = version.split(separator: ".", omittingEmptySubsequences: false)
        // `Int` also accepts a sign.
        let numbers = parts.compactMap { $0.allSatisfy(\.isNumber) ? Int($0) : nil }
        return parts.count == 3 && numbers.count == 3 ? numbers : nil
    }

    /// The only two fields of the answer that the app reads.
    private struct Release: Decodable {
        var tag: String
        var page: String

        enum CodingKeys: String, CodingKey {
            case tag = "tag_name"
            case page = "html_url"
        }
    }
}

/// Follows no redirect. Decision 010/D1 allows one request, so the answer with the redirect counts as a failure.
private final class NoRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(
        _ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest, completionHandler: @escaping @Sendable (URLRequest?) -> Void
    ) {
        completionHandler(nil)
    }
}
