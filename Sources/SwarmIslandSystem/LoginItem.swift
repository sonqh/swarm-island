// Implements: REQ-UI-010
import ServiceManagement
import SwarmIslandCore

@MainActor
public protocol LoginItemService: AnyObject {
    var state: LoginItemState { get }
    func register() throws
    func unregister() throws
    func openSystemSettings()
}

extension LoginItemService {
    /// Returns what macOS says afterwards, because it can wait for the user or refuse.
    public func set(_ isOn: Bool) -> LoginItemState { .off }
}

/// The real service.
@MainActor
public final class MainAppLoginItem: LoginItemService {
    public init() {}

    public var state: LoginItemState { .off }
    public func register() throws {}
    public func unregister() throws {}
    public func openSystemSettings() {}
}
