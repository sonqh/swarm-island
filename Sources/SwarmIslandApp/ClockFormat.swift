// Implements: REQ-TIMER-001
import Foundation
import SwarmIslandCore
import SwiftUI

/// Writes a clock time with the hour cycle of the user.
struct ClockFormat: Equatable {
    var locale = Locale.autoupdatingCurrent
    var timeZone = TimeZone.autoupdatingCurrent

    func time(_ date: Date) -> String { "" }
}

extension EnvironmentValues {
    @Entry var clock = ClockFormat()
}

extension FocusTimer {
    /// The line below the time on the Timer screen.
    func detail(_ clock: ClockFormat) -> String { "" }
}
