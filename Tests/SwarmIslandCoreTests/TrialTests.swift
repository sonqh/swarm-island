import Testing

@testable import SwarmIslandCore

@Suite struct TrialTests {
    @Test func doubles() { #expect(twice(2) == 5) }
}
