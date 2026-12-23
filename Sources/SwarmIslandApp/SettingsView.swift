// Implements: REQ-UI-010
// Implements: REQ-UI-007
import SwarmIslandCore
import SwiftUI

/// A shortcut that macOS refused.
struct ShortcutConflict: Equatable {
    var choice: IslandSettings.ShortcutChoice
    var isUsedByAnotherApp = true

    var title: String {
        isUsedByAnotherApp ? "Another app uses \(choice.label)" : "macOS did not accept \(choice.label)"
    }
}

extension IslandSettings.ShortcutChoice {
    var label: String {
        switch self {
        case .optionSpace: "⌥ Space"
        case .controlOptionSpace: "⌃⌥ Space"
        }
    }

    var other: Self { self == .optionSpace ? .controlOptionSpace : .optionSpace }
}

struct SettingsView: View {
    enum Page: Hashable { case general, privacy }

    let settings: IslandSettings
    let loginItem: LoginItemState
    var conflict: ShortcutConflict?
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
                Text(IslandSettings.ShortcutChoice.optionSpace.label).tag(
                    IslandSettings.ShortcutChoice.optionSpace)
                Text(IslandSettings.ShortcutChoice.controlOptionSpace.label).tag(
                    IslandSettings.ShortcutChoice.controlOptionSpace)
            } label: {
                Text("Open the island")
                Text("Clicking the notch or the menu bar icon does the same")
            }
            if let conflict {
                LabeledContent {
                    Button("Use \(conflict.choice.other.label)", action: useOtherShortcut)
                } label: {
                    Text(conflict.title)
                    Text("The menu bar icon still opens the island")
                }
            }
            Picker("Show the island", selection: binding(\.placement)) {
                Text("At the notch").tag(IslandSettings.Placement.automatic)
                Text("Below the menu bar").tag(IslandSettings.Placement.menuBar)
            }
            // Music has no choice here before change 005 can show it.
            Picker(selection: binding(\.closedIsland)) {
                Text("Automatic").tag(IslandSettings.ClosedIsland.automatic)
                Text("Next meeting").tag(IslandSettings.ClosedIsland.meeting)
                Text("Timer").tag(IslandSettings.ClosedIsland.timer)
            } label: {
                Text("Closed island shows")
                Text("Your choice stays while it is active")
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

    func useOtherShortcut() {
        if let conflict { change(\.shortcut, to: conflict.choice.other) }
    }

    private func binding<Value>(_ key: WritableKeyPath<IslandSettings, Value>) -> Binding<Value> {
        Binding(get: { settings[keyPath: key] }, set: { change(key, to: $0) })
    }

    private func change<Value>(_ key: WritableKeyPath<IslandSettings, Value>, to value: Value) {
        var next = settings
        next[keyPath: key] = value
        onChange(next)
    }
}
