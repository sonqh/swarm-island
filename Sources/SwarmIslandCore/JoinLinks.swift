// Implements: REQ-MEET-003
import Foundation

/// Finds the link of a known meeting service. Anyone can send an invitation, so each other host is refused.
public enum JoinLinks {
    private struct Service {
        var name: String
        var hosts: [String]
        var paths: [String]
    }

    private static let services = [
        Service(name: "Zoom", hosts: ["zoom.us", "zoomgov.com"], paths: ["/j/", "/my/", "/w/", "/s/"]),
        Service(name: "Google Meet", hosts: ["meet.google.com"], paths: ["/"]),
        Service(
            name: "Teams", hosts: ["teams.microsoft.com", "teams.live.com"],
            paths: ["/l/meetup-join/", "/meet/"]),
        Service(name: "Webex", hosts: ["webex.com"], paths: ["/"]),
        Service(name: "FaceTime", hosts: ["facetime.apple.com"], paths: ["/join"]),
    ]

    /// The first known link in the URL field, then in the location, then in the notes.
    public static func find(url: URL?, location: String?, notes: String?) -> JoinLink? {
        url.flatMap(link) ?? location.flatMap(firstLink) ?? notes.flatMap(firstLink)
    }

    private static func firstLink(in text: String) -> JoinLink? {
        guard let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue)
        else { return nil }
        var found: JoinLink?
        detector.enumerateMatches(in: text, range: NSRange(text.startIndex..., in: text)) { match, _, stop in
            found = match?.url.flatMap(link)
            if found != nil { stop.pointee = true }
        }
        return found
    }

    /// A user name or a port in the address has no use here and can hide the real host.
    private static func link(_ url: URL) -> JoinLink? {
        guard url.scheme?.lowercased() == "https", url.user() == nil, url.port == nil,
            let host = url.host()?.lowercased()
        else { return nil }
        let path = url.path()
        let service = services.first { service in
            service.hosts.contains { host == $0 || host.hasSuffix(".\($0)") }
                && service.paths.contains { path.hasPrefix($0) }
        }
        guard let service, path != "/" else { return nil }
        return JoinLink(service: service.name, url: url)
    }
}
