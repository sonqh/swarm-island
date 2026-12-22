// Implements: REQ-UI-010
// Implements: REQ-UI-007
import SwarmIslandCore
import SwiftUI

struct SettingsView: View {
    enum Page: Hashable { case general, privacy }

    let settings: IslandSettings
    let loginItem: LoginItemState
    /// The shortcut that macOS refused, because another app owns it.
    var refusedShortcut: IslandSettings.ShortcutChoice?
    var page = Page.general
    var onChange: (IslandSettings) -> Void = { _ in }
    var onLoginItem: (Bool) -> Void = { _ in }
    var onOpenLoginItems: () -> Void = {}

    @State private var chosenPage: Page?

    var body: some View {
        TabView(selection: Binding(get: { chosenPage ?? page }, set: { chosenPage = $0 })) {
            Tab("General", systemImage: "gearshape", value: Page.general) { form { general } }
            Tab("Privacy", systemImage: "hand.raised", value: Page.privacy) { form { privacy } }
        }
        .frame(width: Layout.settingsWidth)
        .fixedSize()
    }

    private func form(@ViewBuilder _ content: () -> some View) -> some View {
        Form(content: content)
            .formStyle(.grouped)
            .scrollDisabled(true)
            .fixedSize(horizontal: false, vertical: true)
    }

    @ViewBuilder private var general: some View {
        Section {
            Toggle("Open at login", isOn: Binding(get: { loginItem != .off }, set: onLoginItem))
            if loginItem == .needsApproval {
                LabeledContent("macOS needs your approval") {
                    Button("Open Login Items", action: onOpenLoginItems)
                }
            }
        }
        Section {
            Picker(selection: binding(\.shortcut)) {
                Text(name(of: .optionSpace)).tag(IslandSettings.ShortcutChoice.optionSpace)
                Text(name(of: .controlOptionSpace)).tag(IslandSettings.ShortcutChoice.controlOptionSpace)
            } label: {
                Text("Open the island")
                Text("Clicking the notch or the menu bar icon does the same")
            }
            if let refusedShortcut {
                let other = other(than: refusedShortcut)
                LabeledContent {
                    Button("Use \(name(of: other))") { change(\.shortcut, to: other) }
                } label: {
                    Text("Another app uses \(name(of: refusedShortcut))")
                    Text("The menu bar icon still opens the island")
                }
            }
            Picker("Show the island", selection: binding(\.placement)) {
                Text("At the notch").tag(IslandSettings.Placement.automatic)
                Text("Below the menu bar").tag(IslandSettings.Placement.menuBar)
            }
            Toggle("Larger text", isOn: binding(\.largerText))
        }
    }

    private var privacy: some View {
        Section {
            Toggle(isOn: binding(\.privateMode)) {
                Text("Private mode")
                Text("For screen sharing. Hides meeting titles, file names, previews and task names.")
            }
            Toggle(isOn: binding(\.quietMode)) {
                Text("Quiet mode")
                Text(
                    "No pop-ups from the charger, headphones or assistants. The marker beside the notch still updates."
                )
            }
        }
    }

    private func binding<Value>(_ key: WritableKeyPath<IslandSettings, Value>) -> Binding<Value> {
        Binding(get: { settings[keyPath: key] }, set: { change(key, to: $0) })
    }

    private func change<Value>(_ key: WritableKeyPath<IslandSettings, Value>, to value: Value) {
        var next = settings
        next[keyPath: key] = value
        onChange(next)
    }

    private func name(of shortcut: IslandSettings.ShortcutChoice) -> String {
        switch shortcut {
        case .optionSpace: "⌥ Space"
        case .controlOptionSpace: "⌃⌥ Space"
        }
    }

    private func other(than shortcut: IslandSettings.ShortcutChoice) -> IslandSettings.ShortcutChoice {
        shortcut == .optionSpace ? .controlOptionSpace : .optionSpace
    }
}
