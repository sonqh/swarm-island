// Implements: REQ-UI-010

/// What macOS says about Open at login. The app never stores it.
public enum LoginItemState: Equatable, Sendable {
    case off, on
    /// The user must allow it in System Settings.
    case needsApproval
}
