import Foundation
import SwarmIslandCore
import Testing

@testable import SwarmIslandSystem

@MainActor
struct SystemTimeTests {
    private let past = Date(timeIntervalSinceReferenceDate: 0)

    // Covers: REQ-RES-001
    @Test func theTimeIsThePresentTime() {
        #expect(SystemTime().now.timeIntervalSinceReferenceDate > 0)
    }

    // Covers: REQ-RES-001
    @Test(.timeLimit(.minutes(1))) func aPastDateFiresLaterAndNotInsideSet() async {
        let scheduler = SystemScheduler()
        var fired = false

        await withCheckedContinuation { done in
            scheduler.set(past) {
                fired = true
                done.resume()
            }
            #expect(!fired)
        }

        #expect(fired)
    }

    // Covers: REQ-RES-001
    @Test(.timeLimit(.minutes(1))) func aReplacedOrCancelledDeadlineNeverFires() async {
        let scheduler = SystemScheduler()
        var stale = 0

        scheduler.set(past) { stale += 1 }
        scheduler.set(nil) { stale += 1 }
        scheduler.set(past) { stale += 1 }
        await withCheckedContinuation { done in
            scheduler.set(past) { done.resume() }
        }

        #expect(stale == 0)
    }

    // Covers: REQ-RES-001
    @Test func aShortWaitHasASmallTolerance() {
        #expect(SystemScheduler.tolerance(forWait: 0.18) == .milliseconds(20))
        #expect(SystemScheduler.tolerance(forWait: 9.9) == .milliseconds(20))
        #expect(SystemScheduler.tolerance(forWait: 10) == .milliseconds(500))
    }
}
