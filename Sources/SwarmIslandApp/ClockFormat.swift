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

    /// Without AM or PM, for the narrow place beside the camera.
    func shortTime(_ date: Date) -> String {
        var style = Date.FormatStyle(locale: locale).hour(.defaultDigits(amPM: .omitted)).minute()
        style.timeZone = timeZone
        return date.formatted(style)
    }

    /// The times have AM or PM.
    var hasPeriod: Bool { [.oneToTwelve, .zeroToEleven].contains(locale.hourCycle) }

    /// Minutes and seconds, also for more than an hour.
    func minutes(_ interval: TimeInterval) -> String {
        Duration.seconds(interval).formatted(.time(pattern: .minuteSecond).locale(locale))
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
