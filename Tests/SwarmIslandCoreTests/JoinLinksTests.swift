import Foundation
import SwarmIslandCore
import Testing

struct JoinLinksTests {
    private func service(_ url: String) -> String? {
        JoinLinks.find(url: URL(string: url), location: nil, notes: nil)?.service
    }

    // Covers: REQ-MEET-003
    @Test(arguments: [
        ("https://zoom.us/j/123456789", "Zoom"),
        ("https://us02web.zoom.us/j/123?pwd=abc.1", "Zoom"),
        ("https://company.zoom.us/my/anna", "Zoom"),
        ("https://zoom.us/w/123", "Zoom"),
        ("https://zoom.us/s/123", "Zoom"),
        ("https://agency.zoomgov.com/j/123", "Zoom"),
        ("https://meet.google.com/abc-defg-hij", "Google Meet"),
        ("https://teams.microsoft.com/l/meetup-join/19%3ameeting", "Teams"),
        ("https://teams.microsoft.com/meet/123", "Teams"),
        ("https://teams.live.com/meet/123", "Teams"),
        ("https://company.webex.com/meet/anna", "Webex"),
        ("https://facetime.apple.com/join#v=1", "FaceTime"),
        ("https://ZOOM.US/j/1", "Zoom"),
    ])
    func eachServiceIsKnown(url: String, name: String) {
        #expect(service(url) == name)
    }

    // Covers: SCN-MEET-003-1, SCN-MEET-003-3
    @Test(arguments: [
        "https://zoom.us.example.com/j/1", "https://notzoom.us/j/1", "https://example.com/zoom.us/j/1",
        "https://zoom.us@example.com/j/1", "https://user@zoom.us/j/1", "https://zoom.us:8443/j/1",
        "http://zoom.us/j/1", "zoommtg://zoom.us/join?confno=1", "file:///zoom.us/j/1",
        "https://zoom.us/pricing", "https://zoom.us", "https://meet.google.com/", "https://webex.com/",
        "https://teams.microsoft.com/l/channel/1", "https://facetime.apple.com/",
    ])
    func everythingElseIsUnknown(url: String) {
        #expect(service(url) == nil)
    }

    // Covers: SCN-MEET-003-2
    @Test func theURLFieldComesBeforeTheLocationAndTheNotes() {
        let zoom = URL(string: "https://zoom.us/j/1")
        let teams = "Room 4, https://teams.live.com/meet/2"
        let meet = "Join: https://meet.google.com/abc"

        #expect(JoinLinks.find(url: zoom, location: teams, notes: meet)?.service == "Zoom")
        #expect(JoinLinks.find(url: nil, location: teams, notes: meet)?.service == "Teams")
        #expect(JoinLinks.find(url: nil, location: "Room 4", notes: meet)?.service == "Google Meet")
        #expect(
            JoinLinks.find(url: URL(string: "https://example.com"), location: nil, notes: meet)?.service
                == "Google Meet")
        #expect(JoinLinks.find(url: nil, location: nil, notes: nil) == nil)
    }

    // Covers: REQ-MEET-003
    @Test func theNotesGiveTheFirstKnownLinkWithItsPassword() {
        let notes = """
            Agenda: https://docs.example.com/a
            Join Zoom Meeting <https://us02web.zoom.us/j/123?pwd=aB3.1&uname=x>.
            Or https://meet.google.com/abc
            """

        let link = JoinLinks.find(url: nil, location: nil, notes: notes)

        #expect(link?.url.absoluteString == "https://us02web.zoom.us/j/123?pwd=aB3.1&uname=x")
    }

    // A long invitation must not hold the reader up.
    // Covers: REQ-MEET-003
    @Test(.timeLimit(.minutes(1))) func aNoteOf100KilobytesIsSearchedToItsEnd() {
        let filler = String(repeating: "Lorem ipsum https://example.com/a dolor sit amet. ", count: 2100)
        #expect(filler.utf8.count > 100_000)

        let link = JoinLinks.find(url: nil, location: nil, notes: filler + "https://zoom.us/j/9")

        #expect(link?.url.absoluteString == "https://zoom.us/j/9")
    }
}
