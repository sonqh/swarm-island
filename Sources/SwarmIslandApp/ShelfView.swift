// Implements: REQ-SHELF-003
// Implements: REQ-SHELF-004
import SwarmIslandCore
import SwiftUI

struct ShelfView: View {
    let shelf: Shelf
    var isPrivate = false
    var actions = ShelfActions()
    var send: (IslandEvent) -> Void = { _ in }

    @State private var shareAnchor = ViewAnchor.Holder()

    var body: some View {
        VStack(alignment: .leading, spacing: Layout.groupSpacing) {
            header
            if shelf.items.isEmpty {
                empty
            } else {
                VStack(spacing: Layout.listSpacing) {
                    ForEach(shelf.items) { item in
                        ShelfRow(
                            item: item, name: PrivateText.name(of: item, isPrivate: isPrivate),
                            isPrivate: isPrivate,
                            isSelected: shelf.selection.contains(item.id),
                            takesFocus: item.id == shelf.items.first?.id && shelf.removed.isEmpty,
                            actions: actions, send: send)
                    }
                }
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: Layout.buttonSpacing) {
                        use
                        Spacer(minLength: 0)
                        remove
                    }
                    VStack(alignment: .leading, spacing: Layout.buttonSpacing) {
                        HStack(spacing: Layout.buttonSpacing) { use }
                        remove
                    }
                }
            }
            if let note = shelf.note { ShelfNoteRow(note: note, isPrivate: isPrivate) }
            if !shelf.removed.isEmpty { removed }
        }
        .foregroundStyle(Theme.text.color)
        .padding(.horizontal, Layout.openSidePadding)
        .padding(.bottom, Layout.openBottomPadding)
        .onAppear(perform: actions.open)
    }

    private var header: some View {
        HStack(alignment: .top, spacing: Layout.iconSpacing) {
            VStack(alignment: .leading, spacing: Layout.lineSpacing) {
                Text("Shelf")
                    .islandText(.title)
                    .accessibilityAddTraits(.isHeader)
                Text("SwarmIsland keeps a reference, never a copy.")
                    .islandText(.detail)
                    .foregroundStyle(Theme.secondary.color)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 0)
            if !shelf.items.isEmpty, shelf.items.count < Shelf.limit {
                IslandButton("Add files…", action: actions.choose)
            }
        }
    }

    private var empty: some View {
        HStack(spacing: Layout.iconSpacing) {
            Image(systemName: "tray")
                .islandText(.title)
                .foregroundStyle(Theme.secondary.color)
                .frame(width: Layout.iconWidth)
                .accessibilityHidden(true)
            Text("Drop a file on the notch to keep it here")
                .islandText(.row)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
            IslandButton("Choose files…", takesFocus: shelf.removed.isEmpty, action: actions.choose)
        }
        .frame(minHeight: Layout.rowMinHeight)
    }

    @ViewBuilder private var use: some View {
        Group {
            IslandButton("Copy", action: actions.copy)
            IslandButton("Share…") {
                if let view = shareAnchor.view { actions.share(view) }
            }
            .background { ViewAnchor(holder: shareAnchor) }
            IslandButton("Show in Finder", action: actions.showInFinder)
        }
        .disabled(!shelf.canUseSelection)
    }

    private var remove: some View {
        IslandButton("Remove") { send(.shelf(.remove(shelf.selection))) }
            .disabled(shelf.selected.isEmpty)
    }

    private var removed: some View {
        IslandNote {
            Text("Removed \(Shelf.name(of: shelf.removed, isPrivate: isPrivate)). The original is unchanged.")
        } actions: {
            IslandButton("Undo", takesFocus: true) { send(.shelf(.undoRemove)) }
        }
    }
}

private struct ShelfNoteRow: View {
    let note: Shelf.Note
    let isPrivate: Bool

    var body: some View {
        IslandNote {
            Label {
                Text(note.text(isPrivate: isPrivate))
            } icon: {
                let isDone = note.symbol == .done
                Image(systemName: isDone ? "checkmark" : "exclamationmark.triangle.fill")
                    .foregroundStyle((isDone ? Theme.done : Theme.attention).color)
            }
        } actions: {
        }
    }
}

private struct ShelfRow: View {
    let item: ShelfItem
    let name: String
    let isPrivate: Bool
    let isSelected: Bool
    let takesFocus: Bool
    let actions: ShelfActions
    let send: (IslandEvent) -> Void

    @State private var icon: NSImage?

    private struct IconSource: Hashable {
        var id: UUID
        var name: String
        var isPrivate: Bool
        var isAvailable: Bool
    }

    var body: some View {
        HStack(spacing: Layout.buttonSpacing) {
            IslandButton(look: .row(isSelected: isSelected), takesFocus: takesFocus, action: toggle) {
                HStack(spacing: Layout.badgeSpacing) {
                    Image(systemName: isSelected ? "checkmark.square.fill" : "square")
                        .foregroundStyle((isSelected ? Theme.focusRing : Theme.secondary).color)
                        .frame(width: Layout.checkboxWidth)
                    Color.clear.frame(width: Layout.fileIconSize, height: Layout.fileIconSize)
                    VStack(alignment: .leading, spacing: Layout.lineSpacing) {
                        Text(name)
                            .lineLimit(1)
                            .truncationMode(.middle)  // The end of a file name matters.
                        Text(detail)
                            .islandText(.detail)
                            .foregroundStyle((isAvailable ? Theme.secondary : Theme.attention).color)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    Spacer(minLength: 0)
                }
                .overlay(alignment: .leading) {
                    // Above the button, because only a real view can start a drag.
                    DragIcon(image: icon, urls: { await actions.urlsToDrag(item.id) }, onClick: toggle)
                        .frame(width: Layout.fileIconSize, height: Layout.fileIconSize)
                        .opacity(isAvailable ? 1 : Theme.disabledOpacity)
                        .padding(.leading, Layout.fileIconLeading)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("\(name), \(detail)")
            .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
            .accessibilityAction(.default, toggle)
            if !isAvailable {
                IslandButton("Remove") { send(.shelf(.remove([item.id]))) }
                    .accessibilityLabel("Remove \(name)")
            }
        }
        .task(id: IconSource(id: item.id, name: item.name, isPrivate: isPrivate, isAvailable: isAvailable)) {
            let new = await actions.icon(item)
            if !Task.isCancelled, let new { icon = new }
        }
    }

    private var isAvailable: Bool { item.status == .available }

    private var detail: String {
        switch item.status {
        case .available:
            [item.kindLabel, item.byteCount?.formatted(.byteCount(style: .file))]
                .compactMap(\.self).joined(separator: " · ")
        case .missing: "The file was moved or is gone"
        case .denied: "SwarmIsland may not read this file"
        }
    }

    private func toggle() { send(.shelf(.toggled(item.id))) }
}
