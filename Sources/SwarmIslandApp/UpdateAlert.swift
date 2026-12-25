// Implements: REQ-REL-002
import AppKit
import SwarmIslandSystem

/// The alert with the answer to a check for updates.
@MainActor
enum UpdateAlert {
    static func alert(for result: UpdateResult) -> NSAlert {
        let alert = NSAlert()
        switch result {
        case .latest:
            alert.messageText = "You have the latest version"
        case .available(let version, _):
            alert.messageText = "Version \(version) is available"
            alert.addButton(withTitle: "Open Page")
        case .failed:
            alert.messageText = "Could not check for updates"
        }
        // AppKit lets Escape press a button with the title Cancel.
        alert.addButton(withTitle: alert.buttons.isEmpty ? "OK" : "Cancel")
        return alert
    }

    /// The page to open after `answer`. Nil for every button but Open Page.
    static func page(of result: UpdateResult, answer: NSApplication.ModalResponse) -> URL? {
        guard case .available(_, let page) = result, answer == .alertFirstButtonReturn else { return nil }
        return page
    }

    /// Shows the real alert and waits for the button. The user asked for it with a click, so it may take the
    /// keyboard. A click in the menu does not make an app without a Dock icon active.
    static func run(_ alert: NSAlert) -> NSApplication.ModalResponse {
        if let front = NSWorkspace.shared.frontmostApplication, front != .current {
            // The result does not matter. A modal alert stays above other windows in each case.
            _ = NSRunningApplication.current.activate(from: front)
        }
        return alert.runModal()
    }
}
