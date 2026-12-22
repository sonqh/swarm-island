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
    public func set(_ isOn: Bool) -> LoginItemState {
        // A missing approval is an error too, so the state says more than the error.
        if isOn { try? register() } else { try? unregister() }
        return state
    }
}

/// The real service.
@MainActor
public final class MainAppLoginItem: LoginItemService {
    public init() {}

    public var state: LoginItemState {
        switch SMAppService.mainApp.status {
        case .enabled: .on
        case .requiresApproval: .needsApproval
        default: .off
        }
    }

    public func register() throws { try SMAppService.mainApp.register() }
    public func unregister() throws { try SMAppService.mainApp.unregister() }
    public func openSystemSettings() { SMAppService.openSystemSettingsLoginItems() }
}
