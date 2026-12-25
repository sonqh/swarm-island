// Implements: REQ-REL-002
import Foundation

/// The answer to one check for updates.
public enum UpdateResult: Equatable, Sendable {
    case latest
    case available(version: String, page: URL)
    case failed
}

public struct UpdateCheck: Sendable {
    static var configuration: URLSessionConfiguration { .default }

    public init(
        version: String? = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String
    ) {}

    init(version: String?, protocols: [URLProtocol.Type]) {}

    public func run() async -> UpdateResult { .latest }
}
