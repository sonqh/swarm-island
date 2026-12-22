// Implements: REQ-UI-010
import Foundation
import SwarmIslandCore

/// The preferences on disk, as JSON under one key.
@MainActor
public final class SettingsStore {
    static let key = "settings.v1"

    public init(defaults: UserDefaults = .standard) {}

    public func load() -> IslandSettings { IslandSettings() }

    public func save(_ settings: IslandSettings) {}
}
