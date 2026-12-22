import Foundation
import Testing

/// The parent of each suite with a real window. A window that takes the keyboard makes another one lose it,
/// and two serialized suites without a common parent still run at the same time.
@MainActor @Suite(.serialized)
enum WindowTests {}

/// The presenter and SwiftUI answer in a later turn of the run loop.
@MainActor
func wait(until condition: () -> Bool, turns limit: Int = 300) async {
    var turns = 0
    while !condition(), turns < limit {
        turns += 1
        // rule-ok: test-wait SwiftUI draws and animates on the real run loop, which FakeTime cannot move
        try? await Task.sleep(for: .milliseconds(10))
    }
}
