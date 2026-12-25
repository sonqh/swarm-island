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
            alert.addButton(withTitle: "OK")
        case .available(let version, _):
            alert.messageText = "Version \(version) is available"
            alert.addButton(withTitle: "Open Page")
            // AppKit lets Escape press a button with this title.
            alert.addButton(withTitle: "Cancel")
        case .failed:
            alert.messageText = "Could not check for updates"
            alert.addButton(withTitle: "OK")
        }
        // An open alert must not hold back Quit or a logout.
        alert.window.preventsApplicationTerminationWhenModal = false
        return alert
    }

    /// The page to open after `answer`. Nil for every button but Open Page.
    static func page(of result: UpdateResult, answer: NSApplication.ModalResponse) -> URL? {
        guard case .available(_, let page) = result, answer == .alertFirstButtonReturn else { return nil }
        return page
    }

    /// Shows the real alert and waits for the button. With `takesKeyboard` the user is still in the app of the
    /// click, so the alert may take the keyboard. A click in the menu does not make an app without a Dock icon
    /// active.
    static func run(
        _ alert: NSAlert, takesKeyboard: Bool,
        activate: @MainActor () -> Void = { UpdateAlert.comeToFront() },
        modal: @MainActor (NSAlert) -> NSApplication.ModalResponse = { $0.runModal() }
    ) -> NSApplication.ModalResponse {
        if takesKeyboard {
            activate()
        } else {
            // The user works in another app now. The alert stays visible above it and waits for a click.
            alert.window.level = .floating
            alert.window.hidesOnDeactivate = false
        }
        return modal(alert)
    }

    static func comeToFront() {
        if let front = NSWorkspace.shared.frontmostApplication, front != .current {
            // The result does not matter. A modal alert stays above other windows in each case.
            _ = NSRunningApplication.current.activate(from: front)
        }
    }
}
