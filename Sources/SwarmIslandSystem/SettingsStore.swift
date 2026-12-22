// Implements: REQ-UI-010
import Foundation
import SwarmIslandCore

/// The preferences on disk, as JSON under one key.
@MainActor
public final class SettingsStore {
    static let key = "settings.v1"

    private let defaults: UserDefaults

    public init(defaults: UserDefaults = .standard) { self.defaults = defaults }

    /// Damaged data gives the defaults without an alert. The next `save` replaces it.
    public func load() -> IslandSettings {
        guard let data = defaults.data(forKey: Self.key),
            let settings = try? JSONDecoder().decode(IslandSettings.self, from: data)
        else { return IslandSettings() }
        return settings
    }

    public func save(_ settings: IslandSettings) {
        guard let data = try? JSONEncoder().encode(settings) else { return }
        defaults.set(data, forKey: Self.key)
    }
}
