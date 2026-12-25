// Implements: REQ-REL-002
import AppKit

@MainActor
enum UpdateAlert {
    static func run(_ alert: NSAlert) -> NSApplication.ModalResponse { .cancel }
}
