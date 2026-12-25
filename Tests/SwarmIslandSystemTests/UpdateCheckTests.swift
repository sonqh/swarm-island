import Foundation
import Synchronization
import Testing

@testable import SwarmIslandSystem

private let endpoint = "https://api.github.com/repos/sonqh/swarm-island/releases/latest"
private let releases = "https://github.com/sonqh/swarm-island/releases/"

/// What the fake GitHub does with one request.
private enum Answer: Sendable {
    case response(status: Int, body: String)
    case redirect(to: String)
    case failure(URLError.Code)
    case silence
}

private struct Traffic: Sendable {
    var answers: [Answer] = []
    var requests: [URLRequest] = []
    var stops = 0
}

private let traffic = Mutex(Traffic())

/// Stands in for GitHub. It takes each request of the session, so no test reaches the network.
private final class FakeGitHub: URLProtocol {
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        let request = self.request
        let answer = traffic.withLock {
            $0.requests.append(request)
            return $0.answers.isEmpty ? Answer.failure(.badServerResponse) : $0.answers.removeFirst()
        }
        switch answer {
        case .response(let status, let body):
            guard let response = response(status: status, headers: [:]) else { return }
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: Data(body.utf8))
            client?.urlProtocolDidFinishLoading(self)
        case .redirect(let address):
            guard let url = URL(string: address),
                let response = response(status: 301, headers: ["Location": address])
            else { return }
            client?.urlProtocol(self, wasRedirectedTo: URLRequest(url: url), redirectResponse: response)
            client?.urlProtocol(self, didFailWithError: CocoaError(.userCancelled))
        case .failure(let code):
            client?.urlProtocol(self, didFailWithError: URLError(code))
        case .silence:
            break
        }
    }

    override func stopLoading() { traffic.withLock { $0.stops += 1 } }

    private func response(status: Int, headers: [String: String]) -> HTTPURLResponse? {
        request.url.flatMap {
            HTTPURLResponse(url: $0, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)
        }
    }
}

private func release(_ tag: String, page: String? = nil) -> Answer {
    let address = page ?? releases + "tag/" + tag
    return .response(
        status: 200,
        body: #"{"tag_name": "\#(tag)", "html_url": "\#(address)", "body": "Notes", "assets": []}"#)
}

private func updateCheck(installed: String?, _ answers: [Answer]) -> UpdateCheck {
    traffic.withLock { $0 = Traffic(answers: answers) }
    return UpdateCheck(version: installed, protocols: [FakeGitHub.self])
}

private func check(installed: String? = "0.9.0", _ answers: Answer...) async -> UpdateResult {
    await updateCheck(installed: installed, answers).run()
}

private var sent: [URLRequest] { traffic.withLock { $0.requests } }

/// The session starts and stops a request on a thread of its own.
private func wait(until condition: () -> Bool) async {
    var turns = 0
    while !condition(), turns < 300 {
        turns += 1
        // rule-ok: test-wait URLSession runs the request on its own thread, which FakeTime cannot move
        try? await Task.sleep(for: .milliseconds(10))
    }
}

@Suite(.serialized)
struct UpdateCheckTests {
    // Covers: SCN-REL-002-2
    @Test(arguments: [
        ("0.9.0", "0.10.0"), ("0.10.0", "1.0.0"), ("1.2.3", "1.2.4"), ("1.9.9", "1.10.0"),
    ])
    func aHigherNumberIsANewVersion(installed: String, latest: String) async {
        let result = await check(installed: installed, release("v\(latest)"))

        let page = URL(string: releases + "tag/v\(latest)")
        #expect(page.map { result == .available(version: latest, page: $0) } == true)
        #expect(sent.count == 1)
    }

    // Covers: SCN-REL-002-2
    @Test(arguments: [("0.10.0", "v0.10.0"), ("0.10.0", "v0.9.0"), ("1.0.0", "v0.99.99")])
    func theSameOrAnOlderReleaseIsNoNews(installed: String, tag: String) async {
        #expect(await check(installed: installed, release(tag)) == .latest)
        #expect(sent.count == 1)
    }

    // Covers: REQ-REL-002
    @Test(arguments: [
        "0.10.0", "V0.10.0", "v0.10", "v0.10.0.1", "v0.10.0-beta", "v0..1", "v0.+10.0", "latest", "",
    ])
    func aTagThatIsNotThreeNumbersFails(tag: String) async {
        #expect(await check(release(tag)) == .failed)
        #expect(sent.count == 1)
    }

    // Covers: REQ-REL-002
    @Test(arguments: [
        "https://example.com/sonqh/swarm-island/releases/tag/v0.10.0",
        "https://github.com.example.com/sonqh/swarm-island/releases/tag/v0.10.0",
        "http://github.com/sonqh/swarm-island/releases/tag/v0.10.0",
        "https://github.com/other/swarm-island/releases/tag/v0.10.0",
        "https://github.com/sonqh/swarm-island/releases-of-others",
        "file:///Applications",
        "",
        releases + "tag/v0.9.9",
        releases + "tag/v0.10.0/../../../../../evil/repo",
        releases + "tag/v0.10.0?next=elsewhere",
        releases + "../../../evil/repo/releases/tag/v0.10.0",
        releases + "%2e%2e/%2e%2e/%2e%2e/evil/repo/releases/tag/v0.10.0",
        releases + "download/v0.10.0/x.zip",
        "https://user@github.com/sonqh/swarm-island/releases/tag/v0.10.0",
    ])
    func aPageOtherThanTheOneOfTheTagFails(page: String) async {
        #expect(await check(release("v0.10.0", page: page)) == .failed)
        #expect(sent.count == 1)
    }

    // Covers: SCN-REL-002-1
    @Test(arguments: [204, 403, 404, 500])
    func aStatusOtherThan200Fails(status: Int) async {
        let body = #"{"tag_name": "v0.10.0", "html_url": "\#(releases)tag/v0.10.0"}"#

        #expect(await check(.response(status: status, body: body)) == .failed)
        #expect(sent.count == 1)
    }

    // Covers: SCN-REL-002-1
    @Test(arguments: ["", "not JSON", "[]", "{}", #"{"tag_name": "v0.10.0"}"#])
    func anAnswerWithoutBothFieldsFails(body: String) async {
        #expect(await check(.response(status: 200, body: body)) == .failed)
        #expect(sent.count == 1)
    }

    // Covers: SCN-REL-002-1
    @Test func anOfflineMacFailsWithoutASecondTry() async {
        let result = await check(.failure(.notConnectedToInternet), release("v0.10.0"))

        #expect(result == .failed)
        #expect(sent.count == 1)
    }

    // This one waits for the real limit of the session.
    // Covers: SCN-REL-002-1
    @Test(.timeLimit(.minutes(1))) func aSilentServerFailsAfterTenSeconds() async {
        var result: UpdateResult?

        let time = await ContinuousClock().measure {
            result = await check(.silence, release("v0.10.0"))
        }

        #expect(result == .failed)
        #expect(time > .seconds(9))
        #expect(time < .seconds(20))
        #expect(sent.count == 1)
    }

    // Covers: REQ-REL-002
    @Test(.timeLimit(.minutes(1))) func aCancelledCheckStopsTheRequest() async {
        let update = updateCheck(installed: "0.9.0", [.silence])
        var result: UpdateResult?

        let time = await ContinuousClock().measure {
            let running = Task { await update.run() }
            await wait { sent.count == 1 }
            running.cancel()
            result = await running.value
            await wait { traffic.withLock { $0.stops } > 0 }
        }

        #expect(result == .failed)
        #expect(sent.count == 1)
        #expect(traffic.withLock { $0.stops } > 0)
        #expect(time < .seconds(9))
    }

    // Covers: REQ-REL-002
    @Test(arguments: [nil, "", "1.0", "1.0.0-dev", "v1.0.0"])
    func aMissingOrBadInstalledVersionSendsNothing(installed: String?) async {
        #expect(await check(installed: installed, release("v2.0.0")) == .failed)
        #expect(sent.isEmpty)
    }

    // Covers: REQ-REL-002
    @Test func theRequestNamesOnlyTheApp() async throws {
        _ = await check(release("v0.10.0"))

        let request = try #require(sent.first)
        #expect(request.url?.absoluteString == endpoint)
        #expect(request.httpMethod == "GET")
        #expect(request.httpBody == nil)
        #expect(
            request.allHTTPHeaderFields
                == [
                    "User-Agent": "SwarmIsland", "Accept": "application/vnd.github+json",
                    // Without it URLSession can send the languages of the user.
                    "Accept-Language": "en",
                ])
    }

    // Covers: REQ-REL-002, SCN-REL-002-1
    @Test func theSessionKeepsNothingAndWaitsTenSeconds() {
        let configuration = UpdateCheck.configuration

        #expect(configuration.httpCookieStorage == nil)
        #expect(!configuration.httpShouldSetCookies)
        #expect(configuration.urlCache == nil)
        #expect(configuration.urlCredentialStorage == nil)
        #expect(configuration.httpAdditionalHeaders == nil)
        #expect(configuration.timeoutIntervalForRequest == 10)
        #expect(configuration.timeoutIntervalForResource == 10)
    }

    // Covers: REQ-REL-002
    @Test(arguments: [
        "https://example.com/latest", "http://api.github.com/latest",
        "https://api.github.com/repositories/1/releases/latest",
    ])
    func noRedirectIsFollowed(address: String) async {
        let result = await check(.redirect(to: address), release("v0.10.0"))

        #expect(result == .failed)
        #expect(sent.count == 1)
    }

    // The control for the test above. It shows that the fake can redirect at all.
    // Covers: REQ-REL-002
    @Test func theFakeCanRedirect() async throws {
        let moved = "https://api.github.com/repositories/1/releases/latest"
        traffic.withLock { $0 = Traffic(answers: [.redirect(to: moved), release("v0.10.0")]) }
        let configuration = UpdateCheck.configuration
        configuration.protocolClasses = [FakeGitHub.self]
        let session = URLSession(configuration: configuration)
        defer { session.finishTasksAndInvalidate() }

        _ = try await session.data(from: try #require(URL(string: endpoint)))

        #expect(sent.map { $0.url?.absoluteString } == [endpoint, moved])
    }
}
