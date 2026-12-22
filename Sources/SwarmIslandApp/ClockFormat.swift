// Implements: REQ-TIMER-001
import Foundation
import SwarmIslandCore
import SwiftUI

/// Writes a clock time with the hour cycle of the user.
struct ClockFormat: Equatable {
    var locale = Locale.autoupdatingCurrent
    var timeZone = TimeZone.autoupdatingCurrent

    func time(_ date: Date) -> String {
        var style = Date.FormatStyle(date: .omitted, time: .shortened, locale: locale)
        style.timeZone = timeZone
        return date.formatted(style)
    }
}

extension EnvironmentValues {
    @Entry var clock = ClockFormat()
}

extension FocusTimer {
    /// The line below the time on the Timer screen.
    func detail(_ clock: ClockFormat) -> String {
        switch phase {
        case .running(let until): "Ends at \(clock.time(until))"
        case .paused: "Paused"
        case .finished(let end): "Finished at \(clock.time(end))"
        }
    }
}
