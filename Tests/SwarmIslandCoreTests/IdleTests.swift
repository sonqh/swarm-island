import Foundation
import SwarmIslandTestSupport
import Testing

// Covers: REQ-RES-001
@MainActor
struct IdleTests {
    private let time = FakeTime()

    private func date(after seconds: TimeInterval) -> Date {
        time.now.addingTimeInterval(seconds)
    }

    @Test func aDeadlineFiresAtItsDateAndOnlyOnce() {
        var fired = 0
        time.set(date(after: 2)) { fired += 1 }

        time.advance(by: .seconds(1))
        #expect(fired == 0)
        time.advance(by: .seconds(1))
        #expect(fired == 1)
        time.advance(by: .seconds(60))
        #expect(fired == 1)
    }

    @Test func aReplacedDeadlineNeverFires() {
        var fired: [String] = []
        time.set(date(after: 1)) { fired.append("first") }
        time.set(date(after: 2)) { fired.append("second") }

        time.advance(by: .seconds(60))

        #expect(fired == ["second"])
    }

    @Test func aPastDateFiresOnce() {
        var fired = 0
        time.set(date(after: -5)) { fired += 1 }

        time.advance(by: .zero)
        #expect(fired == 1)
        time.advance(by: .seconds(60))
        #expect(fired == 1)
    }

    @Test func settingNilCancels() {
        var fired = 0
        time.set(date(after: 1)) { fired += 1 }
        time.set(nil) { fired += 1 }

        time.advance(by: .seconds(60))

        #expect(fired == 0)
    }

    @Test func aDeadlineSetByTheCallbackFiresInTheSameAdvance() {
        var firedAt: [Date] = []
        let first = date(after: 1)
        let second = date(after: 2)
        time.set(first) {
            firedAt.append(time.now)
            time.set(second) { firedAt.append(time.now) }
        }

        time.advance(by: .seconds(60))

        #expect(firedAt == [first, second])
    }
}
